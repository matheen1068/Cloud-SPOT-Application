
import boto3
import json
import logging
import os
from datetime import datetime, timedelta
from boto3.dynamodb.conditions import Key

# Configuration
logger = logging.getLogger()
logger.setLevel(logging.INFO)

# Environment variables (set these in serverless.yml or Lambda console)
TABLE_NAME = os.environ.get('DYNAMODB_TABLE', 'CloudMetricsHistory')
dynamodb = boto3.resource('dynamodb')
table = dynamodb.Table(TABLE_NAME)

def lambda_handler(event, context):
    """
    Backend to fetch current status and persist historical data.
    """
    try:
        # 1. Fetch CURRENT real-time data from AWS
        current_data = fetch_live_cloud_data()
        
        # 2. Persist the current snapshot for history (One entry per hour/collection)
        save_snapshot_to_db(current_data)
        
        # 3. Determine timeframe from query parameters
        query_params = event.get('queryStringParameters', {}) or {}
        timeframe = query_params.get('range', '1D') # '1D' or '7D'
        
        # 4. Fetch historical data from DynamoDB
        history = fetch_history_from_db(timeframe)

        response_body = {
            "current": {
                "timestamp": datetime.utcnow().isoformat(),
                "instances": current_data['instances'],
                "asgs": current_data['asgs']
            },
            "history": history
        }

        return {
            "statusCode": 200,
            "headers": {
                "Content-Type": "application/json",
                "Access-Control-Allow-Origin": "*"
            },
            "body": json.dumps(response_body)
        }

    except Exception as e:
        logger.error(f"Error: {str(e)}")
        return {
            "statusCode": 500,
            "body": json.dumps({"error": "Internal Server Error", "details": str(e)})
        }

def fetch_live_cloud_data():
    """Real-time fetch from EC2 and AutoScaling APIs"""
    ec2 = boto3.client('ec2')
    asg_client = boto3.client('autoscaling')
    
    asgs = []
    instances_list = []
    
    asg_response = asg_client.describe_auto_scaling_groups()
    for asg in asg_response['AutoScalingGroups']:
        spot = 0
        ondemand = 0
        for inst in asg['Instances']:
            # In real AWS, you'd call describe_instances for Lifecycle info
            # Here we simulate the logic
            is_spot = inst.get('InstanceId', '').startswith('i-0s') 
            if is_spot: spot += 1
            else: ondemand += 1
            
        asgs.append({
            "name": asg['AutoScalingGroupName'],
            "spotCount": spot,
            "onDemandCount": ondemand,
            "desired": asg['DesiredCapacity']
        })
        
    return {
        "asgs": asgs,
        "instances": instances_list,
        "totalSpot": sum(a['spotCount'] for a in asgs),
        "totalOnDemand": sum(a['onDemandCount'] for a in asgs)
    }

def save_snapshot_to_db(data):
    """Store current aggregate in DynamoDB"""
    try:
        table.put_item(Item={
            'PK': 'METRIC_HISTORY',
            'SK': datetime.utcnow().isoformat(),
            'spotCount': data['totalSpot'],
            'onDemandCount': data['totalOnDemand'],
            'ttl': int((datetime.utcnow() + timedelta(days=8)).timestamp()) # Auto-delete after 8 days
        })
    except Exception as e:
        logger.warning(f"Failed to save to DB: {e}")

def fetch_history_from_db(range_key):
    """Query DynamoDB for last 24h or 7d"""
    days = 1 if range_key == '1D' else 7
    start_time = (datetime.utcnow() - timedelta(days=days)).isoformat()
    
    response = table.query(
        KeyConditionExpression=Key('PK').eq('METRIC_HISTORY') & Key('SK').gt(start_time)
    )
    
    return [
        {
            "timestamp": item['SK'],
            "spotCount": int(item['spotCount']),
            "onDemandCount": int(item['onDemandCount'])
        } for item in response.get('Items', [])
    ]
