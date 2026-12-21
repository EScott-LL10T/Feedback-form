# Serverless Feedback Form

A serverless full-stack feedback form web application built with **React**, **Vite**, **Tailwind CSS**, and **AWS**. Users can submit feedback with an optional PDF attachment, receive confirmation, and browse active (unexpired) submitted PDFs directly in the browser.

---

## Features

- **Feedback Submission Form:** Collects name, email, message, and an optional PDF upload (Base64-encoded in the browser).
- **Submitted PDF Viewer:** Fetches active submissions from AWS, filters out missing or expired links, displays submitter metadata, and renders PDFs inline with **Previous / Next** cycling and a new-tab fallback link.
- **Automated Admin Notifications:** Sends formatted HTML emails via Amazon SES whenever new feedback is submitted.
- **Automated CI/CD:** GitHub Actions builds and deploys the frontend to S3/CloudFront and updates the `GetSubmissionsFunction` Lambda automatically on pushes to `main`.

---

## How AWS Ties Into the Project

```mermaid
flowchart LR
    User["User Browser"] -->|HTTPS| CF["Amazon CloudFront"]
    CF -->|Origin Access| S3Web["Private S3 Bucket (Frontend)"]

    User -->|POST /submit| APIGW["API Gateway (REST API)"]
    User -->|GET /submissions| APIGW

    APIGW --> SubmitFn["Lambda: SubmitFeedBackFunction"]
    APIGW --> GetFn["Lambda: GetSubmissionsFunction"]

    SubmitFn -->|Put PDF & Pre-signed URL| S3PDF["Private S3 Bucket (PDFs)"]
    SubmitFn -->|Store metadata + URL| DDB["Amazon DynamoDB"]
    SubmitFn -->|Notify host| SES["Amazon SES"]

    GetFn -->|Scan & filter unexpired URLs| DDB
```

1. **Private S3 + CloudFront (Frontend Hosting):**
   - The compiled React app (`frontend/dist`) is stored in a **private Amazon S3 bucket** and delivered securely over HTTPS through **Amazon CloudFront** so the bucket itself never needs to be publicly exposed.
2. **API Gateway (REST API):**
   - Exposes REST endpoints (`POST /submit` and `GET /submissions`) with CORS support that proxy requests directly to AWS Lambda.
3. **AWS Lambda + S3 + DynamoDB + SES (Submission Flow):**
   - Submitting the form triggers `SubmitFeedBackFunction.py` via API Gateway.
   - The Lambda decodes any attached PDF, uploads it to a private **S3 bucket** as `<feedback_id>.pdf`, and creates a 24-hour pre-signed URL.
   - Submission details (`feedback_id`, `name`, `email`, `message`, `file_url`, `timestamp`) are persisted in **Amazon DynamoDB**.
   - **Amazon SES** emails the host user with the feedback details and a direct link to the PDF attachment.
4. **AWS Lambda + DynamoDB (Retrieval Flow):**
   - Clicking **View Submissions** calls `GetSubmissionsFunction.py` via API Gateway.
   - The Lambda scans **DynamoDB** for records with a `file_url`, checks AWS SigV4/SigV2 signature timestamps to exclude expired or invalid links, and returns active PDF submissions sorted newest-first.
5. **GitHub Actions (Deployment):**
   - `.github/workflows/deploy.yml` builds the Vite frontend, syncs it to S3, invalidates the CloudFront cache, and packages/pushes `GetSubmissionsFunction.py` to AWS Lambda.

---

## Tech Stack

- **Frontend:** React 19, Vite 6, Tailwind CSS v4
- **Backend:** Python 3 (AWS Lambda, `boto3`)
- **Cloud & Infrastructure:** Amazon S3, CloudFront, API Gateway (REST), Lambda, DynamoDB, SES
- **CI/CD:** GitHub Actions

---

## Project Structure

```text
feedback-form/
├── .github/
│   └── workflows/
│       └── deploy.yml                  # CI/CD pipeline for S3, CloudFront, and Lambda
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Button.jsx              # Reusable styled button component
│   │   │   ├── Card.jsx                # Reusable frosted-glass card container
│   │   │   ├── Footer.jsx              # Page footer
│   │   │   ├── Form.jsx                # Feedback submission form & confirmation modal
│   │   │   ├── FormInput.jsx           # Reusable input/textarea/file field component
│   │   │   ├── Header.jsx              # Dynamic page header
│   │   │   └── Submissions.jsx         # Live PDF submissions viewer with Prev/Next cycling
│   │   ├── App.jsx                     # Top-level view switching (Form <-> Submissions)
│   │   ├── index.css                   # Tailwind CSS entry & background styling
│   │   └── main.jsx                    # React entry point
│   ├── .env.example                    # Example frontend API endpoint configuration
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── lambda/
│   ├── SubmitFeedBackFunction.py       # Handles POST /submit (S3 upload, DynamoDB write, SES email)
│   └── GetSubmissionsFunction.py       # Handles GET /submissions (DynamoDB scan & expiry filter)
├── .gitignore
└── README.md
```

---

## Project Setup

### 1. Local Frontend Development

```bash
cd frontend
npm install
```

Copy the example environment file and set your API Gateway endpoints if needed:

```bash
cp .env.example .env.local
```

```env
VITE_FEEDBACK_API_URL=https://<your-api-id>.execute-api.<region>.amazonaws.com/prod/submit
VITE_SUBMISSIONS_API_URL=https://<your-api-id>.execute-api.<region>.amazonaws.com/prod/submissions
```

Start the local dev server:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

### 2. AWS Configuration

- **DynamoDB Table:** Stores feedback items keyed by `feedback_id` (`TABLE_NAME`).
- **S3 Buckets:**
  - One private bucket for the static frontend served via **CloudFront**.
  - One private bucket for uploaded PDF attachments (`BUCKET_NAME`).
- **SES:** Verify the sender/recipient `ADMIN_EMAIL` address in Amazon SES.
- **Lambda Functions:**
  - `SubmitFeedBackFunction` (Handler: `SubmitFeedBackFunction.lambda_handler`) — needs IAM permissions for `s3:PutObject`, `s3:GetObject`, `dynamodb:PutItem`, and `ses:SendEmail`.
  - `GetSubmissionsFunction` (Handler: `GetSubmissionsFunction.lambda_handler`) — needs IAM permission for `dynamodb:Scan`.
- **API Gateway (REST API):**
  - `POST /submit` → `SubmitFeedBackFunction` (Lambda Proxy Integration enabled + CORS).
  - `GET /submissions` → `GetSubmissionsFunction` (Lambda Proxy Integration enabled + CORS).

### 3. GitHub Actions Secrets

Configure the following secrets in **Repository Settings → Secrets and variables → Actions** for automated deployment:

| Secret | Description |
| --- | --- |
| `AWS_ACCESS_KEY_ID` | IAM access key with S3, CloudFront, and Lambda update permissions |
| `AWS_SECRET_ACCESS_KEY` | IAM secret access key |
| `AWS_REGION` | AWS region (e.g. `eu-north-1`) |
| `S3_BUCKET` | Target S3 bucket name for the built frontend |
| `CLOUDFRONT_DIST_ID` | *(Optional)* CloudFront distribution ID for cache invalidation |
| `VITE_FEEDBACK_API_URL` | API Gateway `POST /submit` URL |
| `VITE_SUBMISSIONS_API_URL` | API Gateway `GET /submissions` URL |
| `GET_SUBMISSIONS_LAMBDA_NAME` | *(Optional)* AWS Lambda function name for `GetSubmissionsFunction` |

---

## Development Story

This is my story of how development panned out. First, I began by creating index.html (now oldindex.html) as the mock front-end, and while experimenting with Lambda, I built the submit feedback function. Next, with these files, I created an account on the AWS Console and began creating the two S3 buckets, the DynamoDB table, the SES verified identity, CloudFront hosting, the Lambda function, and API Gateway. Next, since this was before my CI/CD pipeline was built, I manually set up the Lambda functions and front-end. Finally, for this beta version of the project, I tried to access the API Gateway URL from the working front-end and was met with permission errors. This led me to create policies for API Gateway and IAM roles in AWS to allow access to the Lambda functions. Once this was fixed, I tested it again and was met with a Lambda function error in CloudWatch Logs showing that the function could not access S3 and DynamoDB. This led me to attach IAM policies to the Lambda execution role to allow it to access S3 and DynamoDB. Finally, this beta worked perfectly, and I began to pivot my development to React. However, since React has a lot of files to manage and making changes to the Lambda functions meant manually updating them, I decided to set up a CI/CD pipeline so I could push files directly from version control to AWS using GitHub Actions and deploy.yml, utilizing GitHub Secrets for sensitive project details like AWS credentials and configuration URLs. Once that was set up with a few test commits, I could then start the React development. I developed a similar React form from the HTML. Then, once completed, I decided I also wanted to be able to fetch the submissions and their PDF links from DynamoDB (with the PDFs hosted in S3). So, first I added a new submissions section to the front-end with dummy submissions to see how they would look and tweak the UI. Then I implemented the GetSubmissionsFunction in Lambda and updated API Gateway to include the /submissions endpoint. Finally, I updated the React front-end to utilize the new API Gateway endpoint to fetch the data from DynamoDB and view it, and I added IAM policies to allow the function to access the database. This meant the functionality part of the application was finalized for my requirements and what I wanted to build. However, I wanted to add my own domain to make the project publicly accessible without the id.cloudfront.net URL. So I utilized my personal professional domain with my GitHub username and set up a subdomain. When implementing this, I had to make small changes on the AWS side of the project, like updating the CORS settings on the API Gateway REST API to allow my new front-end URL. However, the submission was failing without reaching the Lambda function CloudWatch Logs for submitFeedbackFunction, meaning there was an issue with API Gateway. After enabling CORS, deploying the API, and testing the application, the form was still not submitting and the front-end was receiving a fail message. This led me to troubleshoot the response headers using the browser's Inspect tool, where I realized API Gateway was returning the URL surrounded by literal single quotes (''), which caused the browser to reject it. I was able to resolve this in API Gateway by re-enabling CORS and fixing the origin format. This resolved the issue, and the application now works as intended and is deployed at the URL found in this repo.