output "uploads_bucket_name" {
  description = "Name of the uploads bucket created for the backend"
  value       = try(aws_s3_bucket.uploads[0].bucket, null)
}

output "backend_repository_url" {
  description = "Container registry repository URL for backend images"
  value       = try(aws_ecr_repository.backend[0].repository_url, null)
}
