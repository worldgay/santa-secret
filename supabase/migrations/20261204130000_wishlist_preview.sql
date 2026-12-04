-- Product preview pulled from the link (marketplace autofill).
alter table public.wishlist_items
  add column image_url text check (image_url ~* '^https://' and char_length(image_url) <= 1000),
  add column price text check (char_length(price) <= 40);
