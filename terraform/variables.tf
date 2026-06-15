variable "aws_region" {
  default = "us-east-1"
}

variable "project_name" {
  default = "gitops-app"
}

variable "environment" {
  default = "dev"
}

variable "github_org" {
  description = "Your GitHub username or org"
  default     = "YOUR_GITHUB_USERNAME"
}

variable "github_repo" {
  description = "Your GitHub repo name"
  default     = "gitops-pipeline"
}
