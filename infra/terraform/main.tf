terraform {
  required_version = ">= 1.6.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

locals {
  environment = var.environment
}

# ----------------------------------------------------------------------------
# Placeholder resources. Replace the bodies with real infrastructure
# definitions before deploying to staging or production.
# ----------------------------------------------------------------------------

# Example: S3 bucket supporting file uploads from the backend.
resource "aws_s3_bucket" "uploads" {
  count  = var.enable_example_resources ? 1 : 0
  bucket = var.uploads_bucket_name

  tags = {
    Environment = local.environment
    ManagedBy   = "terraform"
  }
}

# Example: Elastic Container Registry repository for backend images.
resource "aws_ecr_repository" "backend" {
  count                = var.enable_example_resources ? 1 : 0
  name                 = "${var.project_slug}-backend"
  image_tag_mutability = "MUTABLE"

  encryption_configuration {
    encryption_type = "AES256"
  }

  tags = {
    Environment = local.environment
    ManagedBy   = "terraform"
  }
}
