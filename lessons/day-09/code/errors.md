# Error Reference

## ERR-4021 Payment declined

ERR-4021 means the bank declined the card. Ask the customer to check the card with their bank, or to add another card under Billing.

## ERR-4012 Webhook signature invalid

ERR-4012 means a webhook was refused because its signature didn't match. The usual cause is an old signing secret. Copy the new secret from Settings, then Developers.

## ERR-5003 Export timed out

ERR-5003 means an export took longer than 30 minutes and was cancelled. Ask the customer to export one project at a time.

## Sync Agent 2.3

Sync Agent 2.3 added support for symbolic links. The agent needs outgoing access on port 443.
