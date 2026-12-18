import json
import os
from datetime import datetime, timedelta, timezone
from urllib.parse import parse_qs, urlparse

import boto3
from boto3.dynamodb.conditions import Attr

# Configurable variables with defaults matching SubmitFeedBackFunction.py
TABLE_NAME = os.environ.get('TABLE_NAME', 'Feedback-escott-ll10t')
REGION = os.environ.get('REGION', 'eu-north-1')

CORS_HEADERS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': '*',
    'Access-Control-Allow-Methods': 'GET,OPTIONS',
}

# Initialize DynamoDB resource
dynamodb = boto3.resource('dynamodb', region_name=REGION)


def is_valid_unexpired_pdf_url(file_url, now=None):
    """Return True only if file_url is a valid, non-expired S3 pre-signed PDF URL."""
    if not file_url or not isinstance(file_url, str):
        return False

    try:
        parsed = urlparse(file_url)
        if parsed.scheme not in ('http', 'https') or not parsed.netloc:
            return False

        if not parsed.path.lower().endswith('.pdf'):
            return False

        query = parse_qs(parsed.query)
        current_time = now or datetime.now(timezone.utc)

        # AWS Signature Version 4 (default in eu-north-1): X-Amz-Date + X-Amz-Expires
        amz_date_values = query.get('X-Amz-Date')
        amz_expires_values = query.get('X-Amz-Expires')
        if amz_date_values and amz_expires_values:
            signed_at = datetime.strptime(
                amz_date_values[0], '%Y%m%dT%H%M%SZ'
            ).replace(tzinfo=timezone.utc)
            expires_in = int(amz_expires_values[0])
            expiry_time = signed_at + timedelta(seconds=expires_in)
            return expiry_time > current_time

        # AWS Signature Version 2 fallback: Expires (Unix epoch seconds)
        expires_values = query.get('Expires')
        if expires_values:
            expiry_time = datetime.fromtimestamp(
                int(expires_values[0]), tz=timezone.utc
            )
            return expiry_time > current_time

        return False
    except (ValueError, TypeError, OverflowError):
        return False


def scan_all_submissions(table):
    """Scan all items from DynamoDB that have a non-null file_url, handling pagination."""
    items = []
    scan_kwargs = {
        'FilterExpression': Attr('file_url').exists() & Attr('file_url').ne(None)
    }

    while True:
        response = table.scan(**scan_kwargs)
        items.extend(response.get('Items', []))
        last_key = response.get('LastEvaluatedKey')
        if not last_key:
            break
        scan_kwargs['ExclusiveStartKey'] = last_key

    return items


def lambda_handler(event, context):
    print('Event received:', json.dumps(event))

    # CORS preflight handling (supports both REST API and HTTP API event formats)
    http_method = event.get('httpMethod') or (
        event.get('requestContext', {}).get('http', {}).get('method')
    )
    if http_method == 'OPTIONS':
        return {
            'statusCode': 200,
            'headers': CORS_HEADERS,
            'body': '',
        }

    try:
        table = dynamodb.Table(TABLE_NAME)
        items = scan_all_submissions(table)
        now = datetime.now(timezone.utc)

        valid_submissions = []
        for item in items:
            file_url = item.get('file_url')
            if not is_valid_unexpired_pdf_url(file_url, now=now):
                continue

            feedback_id = item.get('feedback_id', '')
            valid_submissions.append({
                'feedback_id': feedback_id,
                'name': item.get('name', ''),
                'email': item.get('email', ''),
                'message': item.get('message', ''),
                'file_url': file_url,
                'file_name': f'{feedback_id}.pdf' if feedback_id else 'submission.pdf',
                'timestamp': item.get('timestamp', ''),
            })

        # Sort newest submissions first
        valid_submissions.sort(
            key=lambda entry: entry.get('timestamp', ''),
            reverse=True,
        )

        return {
            'statusCode': 200,
            'headers': {
                **CORS_HEADERS,
                'Content-Type': 'application/json',
            },
            'body': json.dumps({
                'submissions': valid_submissions,
                'count': len(valid_submissions),
            }),
        }

    except Exception as e:
        print('Error occurred:', str(e))
        return {
            'statusCode': 500,
            'headers': {
                **CORS_HEADERS,
                'Content-Type': 'application/json',
            },
            'body': json.dumps({
                'message': 'Internal server error',
                'error': str(e),
            }),
        }
