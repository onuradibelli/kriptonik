# CI Notu
- deploy.yml: validate (tsc+build) → deploy (wrangler, keep_vars=true) → purge → deploy-done (Bearer auth)
- Secret'lar Cloudflare dashboard'da Secret tipinde tutulur; wrangler.json'da düz metin YOK (P0-1).
