variable "aws_region" {
  description = "AWS region to deploy resources into"
  type        = string
  default     = "us-east-1"
}

variable "environment" {
  description = "Workspace or deployment environment identifier (dev/staging/prod)"
  type        = string
}

variable "project_slug" {
  description = "Slug used for naming shared resources"
  type        = string
  default     = "pharma-try"
}

variable "uploads_bucket_name" {
  description = "S3 bucket name for storing uploaded assets"
  type        = string
  default     = "pharma-try-uploads"
}

variable "enable_example_resources" {
  description = "Toggle to provision example resources in the scaffold"
  type        = bool
  default     = false
}
