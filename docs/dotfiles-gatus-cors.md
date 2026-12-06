# Live status on /fleet: the dotfiles side

**Done** in the dotfiles (`modules/nixos/services/gatus/default.nix`, personal
instance only), and `STATUS_LIVE` is on. Kept for reference.

The `/fleet` page reads gatus at
`https://status.isabelroses.com/api/v1/endpoints/statuses` from the browser.
Browsers block that cross-origin read unless gatus says isabelroses.com may
read it.

The header goes on the status vhost's **server block**:

```nix
nginx.virtualHosts.${cfg.domain}.extraConfig = mkIf cfg.isPersonal ''
  add_header Access-Control-Allow-Origin "https://isabelroses.com" always;
  add_header Vary Origin always;
'';
```

**Not in a `location`:** the nginx module already adds security headers
(Referrer-Policy, CSP frame-ancestors, nosniff) at the server level, and any
`add_header` inside a location makes nginx drop all of them for that location.
gixy reports this as `add_header_redefinition`.

To check it after deploying:

```sh
curl -sI -H 'Origin: https://isabelroses.com' \
  https://status.isabelroses.com/api/v1/endpoints/statuses | grep -i access-control
```
