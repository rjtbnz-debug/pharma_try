# Configure remote state before running terraform init/apply.
# Example for AWS S3 + DynamoDB state backend:
#
# terraform {
#   backend "s3" {
#     bucket         = "your-terraform-state-bucket"
#     key            = "pharma-try/${var.environment}/terraform.tfstate"
#     region         = var.aws_region
#     dynamodb_table = "your-terraform-lock-table"
#     encrypt        = true
#   }
# }
