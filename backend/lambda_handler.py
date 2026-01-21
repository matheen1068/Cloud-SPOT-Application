
import boto3
import json
import logging
import os
from datetime import datetime, timedelta
from boto3.dynamodb.conditions import Key
from decimal import Decimal

# Configuration
logger = logging.getLogger()
logger.setLevel(logging.INFO)

# Environment variables
TABLE_NAME = os.environ.get('DYNAMODB_TABLE', 'CloudMetricsHistory')
dynamodb = boto3.resource('dynamodb')
table = dynamodb.Table(TABLE_NAME)

class DecimalEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, Decimal):
            return int(obj)
        return super(DecimalEncoder, self).default(obj)

def lambda_handler(event, context):
    """
    Highly reliable backend for CloudSpot Unix Dashboard.
    Handles real-time fetching + DynamoDB historical retrieval.
    """
    try:
        # 1. Fetch CURRENT real-time data from AWS APIs
        # In a multi-account setup, you'd iterate through accounts using STS AssumeRole
        current_cloud_status = fetch_live_aws_data()
        
        # 2. Asynchronously (best-effort) save a snapshot for history
        # We only save once per 5 minutes to avoid DB bloat (logic based on timestamp minutes)
        now = datetime.utcnow()
        if now.minute % 5 == 0:
            save_snapshot(current_cloud_status)
        
        # 3. Handle timeframe query from Frontend
        query_params = event.get('queryStringParameters', {}) or {}
        time_range = query_params.get('range', '1D') # '1D' or '7D'
        
        # 4. Get historical trends from DynamoDB
        history = get_historical_data(time_range)

        # 5. Build response
        response_body = {
            "status": "success",
            "server_time": now.isoformat(),
            "realtime": current_cloud_status,
            "history": history
        }

        return {
            "statusCode": 200,
            "headers": {
                "Content-Type": "application/json",
                "Access-Control-Allow-Origin": "*",
                "Cache-Control": "max-age=60" # Hint for API Gateway/CloudFront
            },
            "body": json.dumps(response_body, cls=DecimalEncoder)
        }

    except Exception as e:
        logger.error(f"FATAL_ERROR: {str(e)}")
        return {
            "statusCode": 500,
            "body": json.dumps({"error": "BACKEND_FAILURE", "msg": str(e)})
        }

def fetch_live_aws_data():
    """Fetches real-time counts across all ASGs in the region"""
    asg_client = boto3.client('autoscaling')
    ec2_client = boto3.client('ec2')
    
    asgs_data = []
    total_spot = 0
    total_ondemand = 0
    
    # Get all Auto Scaling Groups
    paginator = asg_client.get_paginator('describe_auto_scaling_groups')
    for page in paginator.paginate():
        for asg in page['AutoScalingGroups']:
            instances = asg['Instances']
            spot_in_asg = 0
            ondemand_in_asg = 0
            
            # Map instance IDs to check lifecycle
            if instances:
                ids = [i['InstanceId'] for i in instances]
                # Describe instances to find actual lifecycle
                reservations = ec2_client.describe_instances(InstanceIds=ids)['Reservations']
                for res in reservations:
                    for inst in res['Instances']:
                        # 'spot' if InstanceLifecycle is present, else 'on-demand'
                        if inst.get('InstanceLifecycle') == 'spot':
                            spot_in_asg += 1
                            total_spot += 1
                        else:
                            ondemand_in_asg += 1
                            total_ondemand += 1
            
            asgs_data.append({
                "name": asg['AutoScalingGroupName'],
                "desired": asg['DesiredCapacity'],
                "spot": spot_in_asg,
                "ondemand": ondemand_in_asg,
                "health": "OK" if all(i['HealthStatus'] == 'Healthy' for i in instances) else "DEGRADED"
            })
            
    return {
        "asgs": asgs_data,
        "totals": {
            "spot": total_spot,
            "ondemand": total_ondemand,
            "fleet": total_spot + total_ondemand
        }
    }

def save_snapshot(data):
    """Persists a slice of data to DynamoDB for 1D/7D charts"""
    try:
        table.put_item(Item={
            'PK': 'METRIC_HISTORY',
            'SK': datetime.utcnow().isoformat(),
            'spotCount': data['totals']['spot'],
            'onDemandCount': data['totals']['ondemand'],
            'ttl': int((datetime.utcnow() + timedelta(days=8)).timestamp())
        })
    except Exception as e:
        logger.error(f"DB_SAVE_ERR: {e}")

def get_historical_data(range_type):
    """Fetches records from DynamoDB based on range"""
    days = 1 if range_type == '1D' else 7
    start_point = (datetime.utcnow() - timedelta(days=days)).isoformat()
    
    res = table.query(
        KeyConditionExpression=Key('PK').eq('METRIC_HISTORY') & Key('SK').gt(start_point)
    )
    
    # Simplify for frontend consumption
    return [
        {
            "timestamp": item['SK'][11:16], # Just HH:mm for labels
            "spotCount": item['spotCount'],
            "onDemandCount": item['onDemandCount']
        } for item in res.get('Items', [])
    ]
