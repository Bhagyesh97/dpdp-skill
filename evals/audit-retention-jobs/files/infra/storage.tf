resource "aws_cloudwatch_log_group" "access" {
  name              = "/fooddash/access"
  retention_in_days = 90
}

# Orders replica run for us by the hosting vendor
resource "hostco_replica" "orders" {
  source                      = "orders"
  erase_after_source_deletion = "30d"
}

# GST invoices. Tax law needs these for longer than the DPDP period.
resource "aws_s3_bucket_lifecycle_configuration" "invoices" {
  bucket = "fooddash-invoices"
  rule {
    id     = "expire"
    status = "Enabled"
    expiration { days = 2920 }
  }
}
