# Day owner dashboard

## Use

Sign in to Day with the provisioned owner account. In Settings → All sections, open **Owner dashboard**, or visit `/admin`. The ordinary Day login is used; there is no second admin password.

The first version is read-only. It shows total accounts, accounts created in the last seven days, files in the private `day-photos` bucket, active request-limit counters and a timestamp. It does not expose customer emails, tasks, nutrition records or images.

The AI request number sums counters whose ten-minute window started within the last ten minutes. It counts attempts recorded by the limiter, including prepared advice; it is not a count of successful model generations or a billing report. Provider configuration flags indicate that the corresponding server setting is present, not that a live provider request succeeded.

## Access model

`day_admin_private.members` stores user IDs. The table has RLS and no client privileges. Only a privileged database operation can provision or revoke membership. User-editable profile metadata and URL parameters never grant access.

The server validates the current Supabase user. Every overview RPC also checks current, confirmed membership in the database, so revocation does not wait for JWT claims to refresh. The exposed wrappers are invoker functions; the narrowly scoped aggregate reads live in a private schema under an empty search path. Guests have no execute privilege. API responses use `private, no-store` and vary by cookie.

The owner specified in the conversation has been provisioned separately. No personal identifier is stored in this repository. Do not automatically grant the first registered user ownership.

## Maintenance

To provision another explicitly authorized owner, first verify their confirmed auth account, then insert only their UUID into `day_admin_private.members` through the privileged SQL editor. To revoke access, remove that membership row. Client applications cannot perform either operation. The original owner must authorize expanding access.

The browser hides the optional Settings entry when membership cannot be checked. `/admin` redirects non-owners to the profile screen and displays a retry state for service outages. A stale overview is removed on account changes or denied refreshes. Ordinary network refresh errors retain the last snapshot with an explicit stale-data message.

The private membership table intentionally has no RLS policies and no client grants; its advisor INFO is an expected default-deny design. Do not add a permissive policy merely to silence it. Existing findings on other project objects are separate from this migration.
