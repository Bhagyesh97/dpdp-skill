resource "aws_cloudwatch_log_group" "api" {
  name              = "learnkart-api"
  retention_in_days = 30
}
resource "aws_db_instance" "main" {
  storage_encrypted = false
}
