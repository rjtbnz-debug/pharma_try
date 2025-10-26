# Deployment Playbook

This document outlines how to deploy the Pharma Try backend, cache, database, and object storage to a cloud environment. The repository includes Terraform scaffolding to accelerate this process.

## Overview

The target architecture assumes:

- **Backend API** running in a container orchestrator (AWS ECS Fargate / Kubernetes / Azure Container Apps).
- **Postgres** managed service (AWS RDS / Azure Database for PostgreSQL / Cloud SQL).
- **Redis** managed cache (AWS ElastiCache / Azure Cache for Redis / Memorystore).
- **Object storage** (AWS S3 / Azure Blob Storage / GCS) replacing the local MinIO instance used in development.

Terraform configuration lives in `infra/terraform/`. The starter files are intentionally minimal—fill in the required providers, networking, IAM policies, and secrets management for your target environment before the first deployment.

## Prerequisites

- Terraform >= 1.6
- Access credentials for the target cloud account (environment variables or local credentials file)
- Remote state backend (e.g. AWS S3 with DynamoDB lock table) configured in `backend.tf`

## Steps

1. **Configure variables**
   - Copy `infra/terraform/terraform.tfvars.example` to `terraform.tfvars` and populate the required values (region, environment name, networking IDs, etc.).
   - Provide secure values for passwords and API keys through a secrets store (HashiCorp Vault, AWS Secrets Manager, etc.) or Terraform Cloud variables.

2. **Initialize Terraform**
   ```bash
   cd infra/terraform
   terraform init
   ```

3. **Review the execution plan**
   ```bash
   terraform plan -out plan.out
   ```

4. **Apply the infrastructure**
   ```bash
   terraform apply plan.out
   ```

5. **Configure application deployment**
   - Build and push the backend Docker image to a registry (ECR, ACR, GCR).
   - Update the task/workload definition to reference the new image and environment variables (Postgres connection details, Redis endpoint, S3 bucket name).
   - Roll out the deployment (e.g. `kubectl apply`, `aws ecs update-service`, or your chosen CD pipeline).

6. **Run database migrations**
   - Invoke migration tooling (Alembic, Prisma, Liquibase, etc.) once the database service is available.

7. **Smoke test**
   - Hit the `/health` endpoint of the deployed backend.
   - Upload a test file using `/upload` and confirm it appears in the configured object store bucket.

## Next Steps

- Integrate the Terraform module with CI/CD to ensure repeatable deployments.
- Wire secrets into the runtime using a secure delivery mechanism (Parameter Store, Secret Manager, etc.).
- Extend the GitHub Actions workflow to run `terraform fmt`/`terraform validate` when infrastructure changes are pushed.
- Add automated migrations and blue/green deployment support as the platform matures.
