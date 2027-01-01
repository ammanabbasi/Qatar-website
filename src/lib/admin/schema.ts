/**
 * The admin's tables, as steps applied once and in order (src/lib/admin/db.ts).
 * Never edit a step that has reached production: add a new one.
 *
 * Rules the database itself enforces, whatever the code does:
 *  - completed sales, returns, payments, stock records and the activity log
 *    cannot be changed or deleted;
 *  - stock on hand and its value only ever change through a stock record;
 *  - a counted item can never go below zero, so the last unit is sold once.
 *
 * Money: whole dirhams (…_dh). Stock: whole base units — pieces, or
 * centimetres for film (pack_base = one roll in centimetres).
 */

export type Migration = { id: number; name: string; sql: string };

export const MIGRATIONS: Migration[] = [
  {
    id: 1,
    name: "base tables",
    sql: `
CREATE TABLE accounts (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username text NOT NULL UNIQUE CHECK (username = lower(username)),
  display_name text NOT NULL,
  role text NOT NULL CHECK (role IN ('owner','staff','system')),
  password_hash text,
  password_from text,
  password_set_at timestamptz,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO accounts (username, display_name, role, active) VALUES ('website', 'Website', 'system', false);

CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  account_id integer NOT NULL REFERENCES accounts(id),
  device text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz
);
CREATE INDEX sessions_account ON sessions (account_id) WHERE ended_at IS NULL;

CREATE TABLE login_slowdown (
  key text PRIMARY KEY,
  fails integer NOT NULL DEFAULT 0,
  last_at timestamptz NOT NULL DEFAULT now(),
  wait_until timestamptz
);

CREATE TABLE settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by integer REFERENCES accounts(id)
);

CREATE TABLE counters (name text PRIMARY KEY, n integer NOT NULL);
INSERT INTO counters VALUES ('sale',1000),('return',1000),('quote',1000),('job',1000),('warranty',1000),('claim',1000),('delivery',1000);

CREATE TABLE activity (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  account_id integer NOT NULL REFERENCES accounts(id),
  action text NOT NULL,
  subject text,
  detail jsonb NOT NULL DEFAULT '{}'
);
CREATE INDEX activity_at ON activity (at DESC);

-- ── products ────────────────────────────────────────────────────────────
CREATE TABLE media (
  hash text PRIMARY KEY,
  content_type text NOT NULL,
  bytes bytea NOT NULL,
  width integer NOT NULL,
  height integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by integer NOT NULL REFERENCES accounts(id)
);

CREATE TABLE products (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  position integer NOT NULL,
  brand text NOT NULL,
  category text NOT NULL,
  use_key text,
  name_en text NOT NULL,
  name_ar text NOT NULL,
  short_en text NOT NULL DEFAULT '',
  short_ar text NOT NULL DEFAULT '',
  long_en text NOT NULL DEFAULT '',
  long_ar text NOT NULL DEFAULT '',
  images jsonb NOT NULL DEFAULT '[]',
  audience text NOT NULL DEFAULT 'both' CHECK (audience IN ('b2c','b2b','both')),
  coming_soon boolean NOT NULL DEFAULT false,
  special_order boolean NOT NULL DEFAULT false,
  on_website boolean NOT NULL DEFAULT true,
  archived boolean NOT NULL DEFAULT false,
  -- specs, featured, highlight, volumesMl, rank, officialUrl, packaging: as the website's product type has them.
  extra jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  content_updated_on date
);

CREATE TABLE variants (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id integer NOT NULL REFERENCES products(id),
  position integer NOT NULL DEFAULT 0,
  key text NOT NULL,
  slug text NOT NULL UNIQUE,
  size_en text NOT NULL DEFAULT '',
  size_ar text NOT NULL DEFAULT '',
  price_dh bigint CHECK (price_dh >= 0),
  original_price_dh bigint CHECK (original_price_dh >= 0),
  badge jsonb,
  barcode text UNIQUE,
  unit text NOT NULL DEFAULT 'piece' CHECK (unit IN ('piece','film')),
  pack_base integer NOT NULL DEFAULT 1 CHECK (pack_base > 0),
  low_level integer CHECK (low_level >= 0),
  last_cost_dh bigint CHECK (last_cost_dh >= 0),
  cost_known boolean NOT NULL DEFAULT false,
  counted_at timestamptz,
  on_hand bigint NOT NULL DEFAULT 0,
  stock_value_dh bigint NOT NULL DEFAULT 0,
  archived boolean NOT NULL DEFAULT false,
  UNIQUE (product_id, key),
  CHECK (unit = 'film' OR pack_base = 1),
  CONSTRAINT stock_not_below_zero CHECK (counted_at IS NULL OR on_hand >= 0),
  CONSTRAINT value_not_below_zero CHECK (stock_value_dh >= 0),
  CONSTRAINT no_value_without_stock CHECK (on_hand > 0 OR stock_value_dh = 0)
);
CREATE INDEX variants_product ON variants (product_id);

-- ── customers ───────────────────────────────────────────────────────────
CREATE TABLE customers (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  mobile text NOT NULL UNIQUE CHECK (mobile ~ '^\\+[1-9][0-9]{7,14}$'),
  name text NOT NULL DEFAULT '',
  email text,
  company text,
  wholesale boolean NOT NULL DEFAULT false,
  credit_on boolean NOT NULL DEFAULT false,
  credit_limit_dh bigint NOT NULL DEFAULT 0 CHECK (credit_limit_dh >= 0),
  language text NOT NULL DEFAULT 'en' CHECK (language IN ('en','ar')),
  note text,
  source text NOT NULL DEFAULT 'shop',
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by integer NOT NULL REFERENCES accounts(id)
);

CREATE TABLE cars (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id integer NOT NULL REFERENCES customers(id),
  plate text,
  make text,
  model text,
  year integer CHECK (year BETWEEN 1950 AND 2100),
  colour text,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by integer NOT NULL REFERENCES accounts(id)
);
CREATE INDEX cars_customer ON cars (customer_id);
CREATE INDEX cars_plate ON cars (plate);

-- Marketing permission is only ever what the customer said, each answer kept.
CREATE TABLE marketing_answers (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id integer NOT NULL REFERENCES customers(id),
  allowed boolean NOT NULL,
  answered_on date NOT NULL,
  source text NOT NULL,
  at timestamptz NOT NULL DEFAULT now(),
  created_by integer NOT NULL REFERENCES accounts(id)
);
CREATE INDEX marketing_customer ON marketing_answers (customer_id, id DESC);

-- ── suppliers and deliveries ────────────────────────────────────────────
CREATE TABLE suppliers (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL,
  mobile text,
  kind text NOT NULL DEFAULT 'supplier' CHECK (kind IN ('supplier','fitter')),
  note text,
  archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by integer NOT NULL REFERENCES accounts(id)
);
CREATE UNIQUE INDEX suppliers_name ON suppliers (lower(name));

CREATE TABLE deliveries (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  no text NOT NULL UNIQUE,
  key text NOT NULL UNIQUE,
  supplier_id integer REFERENCES suppliers(id),
  invoice_no text,
  total_dh bigint NOT NULL CHECK (total_dh >= 0),
  note text,
  day date NOT NULL,
  at timestamptz NOT NULL DEFAULT now(),
  created_by integer NOT NULL REFERENCES accounts(id)
);
CREATE TABLE delivery_lines (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  delivery_id integer NOT NULL REFERENCES deliveries(id),
  variant_id integer NOT NULL REFERENCES variants(id),
  qty integer NOT NULL CHECK (qty > 0),
  base_qty bigint NOT NULL CHECK (base_qty > 0),
  cost_dh bigint NOT NULL CHECK (cost_dh >= 0),
  batch_no text
);

-- ── sales ───────────────────────────────────────────────────────────────
CREATE TABLE sales (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  no text NOT NULL UNIQUE,
  key text NOT NULL UNIQUE,
  channel text NOT NULL CHECK (channel IN ('walkin','whatsapp','wholesale','online','ppf')),
  customer_id integer REFERENCES customers(id),
  subtotal_dh bigint NOT NULL CHECK (subtotal_dh >= 0),
  discount_dh bigint NOT NULL CHECK (discount_dh >= 0),
  discount_label text,
  delivery_dh bigint NOT NULL DEFAULT 0 CHECK (delivery_dh >= 0),
  tax_rate_bp integer NOT NULL DEFAULT 0 CHECK (tax_rate_bp BETWEEN 0 AND 10000),
  tax_dh bigint NOT NULL DEFAULT 0 CHECK (tax_dh >= 0),
  delivery_tax_dh bigint NOT NULL DEFAULT 0 CHECK (delivery_tax_dh >= 0),
  total_dh bigint NOT NULL,
  cash_given_dh bigint,
  note text,
  online_order_id text UNIQUE,
  lead_id integer UNIQUE,
  job_id integer UNIQUE,
  quote_id integer UNIQUE,
  exchange_return_id integer UNIQUE,
  imported boolean NOT NULL DEFAULT false,
  day date NOT NULL,
  at timestamptz NOT NULL,
  created_by integer NOT NULL REFERENCES accounts(id),
  CHECK (total_dh = subtotal_dh - discount_dh + delivery_dh + tax_dh),
  CHECK (discount_dh <= subtotal_dh)
);
CREATE INDEX sales_day ON sales (day);
CREATE INDEX sales_customer ON sales (customer_id);

CREATE TABLE sale_lines (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  sale_id integer NOT NULL REFERENCES sales(id),
  position integer NOT NULL,
  kind text NOT NULL CHECK (kind IN ('product','service','ppf')),
  variant_id integer REFERENCES variants(id),
  name_en text NOT NULL,
  name_ar text NOT NULL,
  size_en text NOT NULL DEFAULT '',
  size_ar text NOT NULL DEFAULT '',
  qty integer NOT NULL CHECK (qty > 0),
  base_qty bigint NOT NULL CHECK (base_qty >= 0),
  unit_dh bigint NOT NULL CHECK (unit_dh >= 0),
  line_dh bigint NOT NULL,
  discount_dh bigint NOT NULL DEFAULT 0 CHECK (discount_dh >= 0),
  net_dh bigint NOT NULL,
  tax_dh bigint NOT NULL DEFAULT 0 CHECK (tax_dh >= 0),
  -- NULL: the cost was not known when it was sold. It can be filled in once, never changed.
  cost_dh bigint CHECK (cost_dh >= 0),
  CHECK (line_dh = unit_dh * qty),
  CHECK (net_dh = line_dh - discount_dh),
  CHECK (kind <> 'product' OR variant_id IS NOT NULL)
);
CREATE INDEX sale_lines_sale ON sale_lines (sale_id);
CREATE INDEX sale_lines_variant ON sale_lines (variant_id);

-- Units sold (a paid website order) that were not on the shelf any more.
CREATE TABLE shortages (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  sale_line_id integer NOT NULL REFERENCES sale_lines(id),
  variant_id integer NOT NULL REFERENCES variants(id),
  base_qty bigint NOT NULL CHECK (base_qty > 0),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','filled','returned')),
  at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz,
  closed_by integer REFERENCES accounts(id)
);
CREATE INDEX shortages_open ON shortages (variant_id) WHERE status = 'open';

CREATE TABLE returns (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  no text NOT NULL UNIQUE,
  key text NOT NULL UNIQUE,
  sale_id integer NOT NULL REFERENCES sales(id),
  kind text NOT NULL CHECK (kind IN ('return','cancel','exchange')),
  reason text NOT NULL CHECK (length(reason) > 0),
  net_dh bigint NOT NULL CHECK (net_dh >= 0),
  tax_dh bigint NOT NULL DEFAULT 0 CHECK (tax_dh >= 0),
  delivery_dh bigint NOT NULL DEFAULT 0 CHECK (delivery_dh >= 0),
  total_dh bigint NOT NULL,
  day date NOT NULL,
  at timestamptz NOT NULL,
  created_by integer NOT NULL REFERENCES accounts(id),
  CHECK (total_dh = net_dh + tax_dh + delivery_dh)
);
CREATE INDEX returns_day ON returns (day);
CREATE INDEX returns_sale ON returns (sale_id);

CREATE TABLE return_lines (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  return_id integer NOT NULL REFERENCES returns(id),
  sale_line_id integer NOT NULL REFERENCES sale_lines(id),
  qty integer NOT NULL CHECK (qty > 0),
  base_qty bigint NOT NULL CHECK (base_qty >= 0),
  net_dh bigint NOT NULL CHECK (net_dh >= 0),
  tax_dh bigint NOT NULL DEFAULT 0 CHECK (tax_dh >= 0),
  cost_dh bigint CHECK (cost_dh >= 0),
  condition text NOT NULL CHECK (condition IN ('good','damaged','none'))
);
CREATE INDEX return_lines_line ON return_lines (sale_line_id);

-- ── stock records ───────────────────────────────────────────────────────
CREATE TABLE stock_moves (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  variant_id integer NOT NULL REFERENCES variants(id),
  qty bigint NOT NULL,
  value_dh bigint NOT NULL,
  reason text NOT NULL CHECK (reason IN
    ('first_count','count','delivery','sale','return','damaged','own_use','film_used','film_back','cost_set')),
  note text,
  sale_line_id integer REFERENCES sale_lines(id),
  return_line_id integer REFERENCES return_lines(id),
  delivery_line_id integer REFERENCES delivery_lines(id),
  job_id integer,
  after_qty bigint,
  day date NOT NULL,
  at timestamptz NOT NULL,
  created_by integer NOT NULL REFERENCES accounts(id),
  CHECK (qty <> 0 OR value_dh <> 0 OR reason IN ('first_count','count'))
);
CREATE INDEX stock_moves_variant ON stock_moves (variant_id, id DESC);
CREATE INDEX stock_moves_day ON stock_moves (day);

-- ── money ───────────────────────────────────────────────────────────────
CREATE TABLE expenses (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  key text NOT NULL UNIQUE,
  category text NOT NULL,
  amount_dh bigint NOT NULL CHECK (amount_dh > 0),
  method text NOT NULL CHECK (method IN ('cash','card','bank')),
  paid_to text,
  note text,
  day date NOT NULL,
  at timestamptz NOT NULL,
  created_by integer NOT NULL REFERENCES accounts(id),
  void_at timestamptz,
  void_reason text,
  void_by integer REFERENCES accounts(id)
);
CREATE INDEX expenses_day ON expenses (day);

CREATE TABLE cash_counts (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  key text NOT NULL UNIQUE,
  day date NOT NULL,
  opening_dh bigint NOT NULL,
  expected_dh bigint NOT NULL,
  counted_dh bigint NOT NULL CHECK (counted_dh >= 0),
  difference_dh bigint NOT NULL,
  taken_out_dh bigint NOT NULL DEFAULT 0 CHECK (taken_out_dh >= 0),
  left_dh bigint NOT NULL CHECK (left_dh >= 0),
  note text,
  summary jsonb NOT NULL,
  last_payment_id bigint NOT NULL,
  at timestamptz NOT NULL,
  created_by integer NOT NULL REFERENCES accounts(id),
  CHECK (difference_dh = counted_dh - expected_dh),
  CHECK (left_dh = counted_dh - taken_out_dh)
);

-- Every movement of money, + into the shop and - out of it. 'account' is what
-- a customer puts on their account, 'exchange' is value carried from a return
-- to its new sale: both settle a sale without money moving.
CREATE TABLE payments (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN
    ('sale','refund','account_payment','expense','expense_void','supplier_payment','cash_in','cash_out')),
  method text NOT NULL CHECK (method IN ('cash','card','bank','sadad','account','exchange')),
  amount_dh bigint NOT NULL CHECK (amount_dh <> 0),
  sale_id integer REFERENCES sales(id),
  return_id integer REFERENCES returns(id),
  customer_id integer REFERENCES customers(id),
  supplier_id integer REFERENCES suppliers(id),
  expense_id integer REFERENCES expenses(id),
  job_id integer,
  online_order_id text,
  reference text,
  note text,
  key text UNIQUE,
  day date NOT NULL,
  at timestamptz NOT NULL,
  created_by integer NOT NULL REFERENCES accounts(id),
  CHECK (kind <> 'sale' OR (sale_id IS NOT NULL AND amount_dh > 0)),
  CHECK (kind <> 'refund' OR (return_id IS NOT NULL AND amount_dh < 0)),
  CHECK (kind NOT IN ('expense','supplier_payment','cash_out') OR amount_dh < 0),
  CHECK (kind NOT IN ('expense_void','cash_in') OR amount_dh > 0),
  CHECK (method <> 'account' OR customer_id IS NOT NULL),
  CHECK (kind <> 'account_payment' OR (customer_id IS NOT NULL AND method NOT IN ('account','exchange')))
);
CREATE INDEX payments_day ON payments (day);
CREATE INDEX payments_sale ON payments (sale_id);
CREATE INDEX payments_customer ON payments (customer_id);
CREATE INDEX payments_supplier ON payments (supplier_id);

-- What is owed to a supplier or fitting partner outside deliveries.
CREATE TABLE supplier_bills (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  supplier_id integer NOT NULL REFERENCES suppliers(id),
  job_id integer,
  amount_dh bigint NOT NULL CHECK (amount_dh <> 0),
  note text,
  day date NOT NULL,
  at timestamptz NOT NULL,
  created_by integer NOT NULL REFERENCES accounts(id)
);

-- ── enquiries, quotes, website orders ───────────────────────────────────
CREATE TABLE leads (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('reserve','cart')),
  ref text NOT NULL,
  customer_id integer NOT NULL REFERENCES customers(id),
  name text NOT NULL,
  mobile text NOT NULL,
  language text NOT NULL DEFAULT 'en',
  variant_id integer REFERENCES variants(id),
  qty integer CHECK (qty > 0),
  -- cart: [{slug, qty, name, size, unitDh|null}], plus delivery details as the customer typed them
  detail jsonb NOT NULL DEFAULT '{}',
  total_dh bigint,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','messaged','sold','closed')),
  messaged_at timestamptz,
  sale_id integer REFERENCES sales(id),
  closed_reason text,
  note text,
  at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (kind <> 'reserve' OR (variant_id IS NOT NULL AND qty IS NOT NULL))
);
CREATE INDEX leads_waiting ON leads (variant_id, at) WHERE kind = 'reserve' AND status IN ('new','messaged');
CREATE INDEX leads_at ON leads (at DESC);
CREATE INDEX leads_ref ON leads (ref);

CREATE TABLE order_notes (
  order_id text PRIMARY KEY,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','ready','done','closed')),
  checked_at timestamptz,
  note text,
  customer_id integer REFERENCES customers(id),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by integer REFERENCES accounts(id)
);

CREATE TABLE quotes (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  no text NOT NULL UNIQUE,
  key text NOT NULL UNIQUE,
  channel text NOT NULL,
  customer_id integer REFERENCES customers(id),
  content jsonb NOT NULL,
  total_dh bigint NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','sold','closed')),
  sale_id integer REFERENCES sales(id),
  valid_until date,
  at timestamptz NOT NULL,
  created_by integer NOT NULL REFERENCES accounts(id)
);

-- ── PPF jobs ────────────────────────────────────────────────────────────
CREATE TABLE jobs (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  no text NOT NULL UNIQUE,
  key text NOT NULL UNIQUE,
  online_order_id text UNIQUE,
  customer_id integer NOT NULL REFERENCES customers(id),
  car_id integer REFERENCES cars(id),
  car_text text NOT NULL DEFAULT '',
  title text NOT NULL,
  -- body, coverage, film keys and parts, as booked
  package jsonb NOT NULL DEFAULT '{}',
  price_dh bigint CHECK (price_dh >= 0),
  status text NOT NULL DEFAULT 'booked' CHECK (status IN ('booked','in_progress','done','cancelled')),
  preferred text,
  booked_for date,
  fitter_id integer REFERENCES suppliers(id),
  fitter_fee_dh bigint CHECK (fitter_fee_dh >= 0),
  other_cost_dh bigint NOT NULL DEFAULT 0 CHECK (other_cost_dh >= 0),
  sale_id integer REFERENCES sales(id),
  note text,
  cancel_reason text,
  language text NOT NULL DEFAULT 'en',
  at timestamptz NOT NULL,
  done_on date,
  created_by integer NOT NULL REFERENCES accounts(id),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX jobs_customer ON jobs (customer_id);

CREATE TABLE job_film (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  job_id integer NOT NULL REFERENCES jobs(id),
  variant_id integer NOT NULL REFERENCES variants(id),
  base_qty bigint NOT NULL CHECK (base_qty > 0),
  roll_no text,
  cost_dh bigint CHECK (cost_dh >= 0),
  move_id bigint REFERENCES stock_moves(id),
  back_move_id bigint REFERENCES stock_moves(id),
  at timestamptz NOT NULL,
  created_by integer NOT NULL REFERENCES accounts(id)
);
CREATE INDEX job_film_job ON job_film (job_id);

-- Installed PPF prices shown on the website: one row per film, coverage and body.
CREATE TABLE ppf_prices (
  film text NOT NULL,
  coverage text NOT NULL,
  body text NOT NULL,
  price_dh bigint NOT NULL CHECK (price_dh > 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by integer REFERENCES accounts(id),
  PRIMARY KEY (film, coverage, body)
);

-- ── warranties ──────────────────────────────────────────────────────────
CREATE TABLE warranties (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  no text NOT NULL UNIQUE,
  key text NOT NULL UNIQUE,
  customer_id integer NOT NULL REFERENCES customers(id),
  car_id integer REFERENCES cars(id),
  sale_id integer REFERENCES sales(id),
  sale_line_id integer REFERENCES sale_lines(id),
  job_id integer REFERENCES jobs(id),
  product text NOT NULL,
  film text,
  roll_no text,
  covers text,
  starts_on date NOT NULL,
  ends_on date NOT NULL,
  note text,
  void_at timestamptz,
  void_reason text,
  void_by integer REFERENCES accounts(id),
  at timestamptz NOT NULL,
  created_by integer NOT NULL REFERENCES accounts(id),
  CHECK (ends_on > starts_on)
);
CREATE INDEX warranties_customer ON warranties (customer_id);

CREATE TABLE claims (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  no text NOT NULL UNIQUE,
  key text NOT NULL UNIQUE,
  warranty_id integer NOT NULL REFERENCES warranties(id),
  problem text NOT NULL,
  was_valid boolean NOT NULL,
  result text NOT NULL DEFAULT 'open' CHECK (result IN ('open','approved','rejected','repaired','replaced')),
  result_note text,
  day date NOT NULL,
  at timestamptz NOT NULL,
  created_by integer NOT NULL REFERENCES accounts(id),
  closed_at timestamptz,
  closed_by integer REFERENCES accounts(id)
);
CREATE INDEX claims_warranty ON claims (warranty_id);

-- ── rules the database keeps ────────────────────────────────────────────
CREATE FUNCTION refuse_change() RETURNS trigger LANGUAGE plpgsql AS $f$
BEGIN
  RAISE EXCEPTION '% records cannot be changed or deleted', TG_TABLE_NAME USING ERRCODE = 'integrity_constraint_violation';
END $f$;

DO $d$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['sales','returns','stock_moves','payments','activity','marketing_answers','deliveries','delivery_lines','supplier_bills','cash_counts'] LOOP
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE OR DELETE ON %I FOR EACH ROW EXECUTE FUNCTION refuse_change()', t || '_final', t);
    EXECUTE format('CREATE TRIGGER %I BEFORE TRUNCATE ON %I FOR EACH STATEMENT EXECUTE FUNCTION refuse_change()', t || '_no_truncate', t);
  END LOOP;
END $d$;

-- Sale and return lines are final too, except that a missing cost may be filled in once.
CREATE FUNCTION cost_once_final() RETURNS trigger LANGUAGE plpgsql AS $f$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.cost_dh IS NULL AND NEW.cost_dh IS NOT NULL
     AND to_jsonb(NEW) - 'cost_dh' = to_jsonb(OLD) - 'cost_dh' THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION '% records cannot be changed or deleted', TG_TABLE_NAME USING ERRCODE = 'integrity_constraint_violation';
END $f$;
CREATE TRIGGER sale_lines_final BEFORE UPDATE OR DELETE ON sale_lines FOR EACH ROW EXECUTE FUNCTION cost_once_final();
CREATE TRIGGER sale_lines_no_truncate BEFORE TRUNCATE ON sale_lines FOR EACH STATEMENT EXECUTE FUNCTION refuse_change();
CREATE TRIGGER return_lines_final BEFORE UPDATE OR DELETE ON return_lines FOR EACH ROW EXECUTE FUNCTION cost_once_final();
CREATE TRIGGER return_lines_no_truncate BEFORE TRUNCATE ON return_lines FOR EACH STATEMENT EXECUTE FUNCTION refuse_change();

-- An expense can only be cancelled, with a reason, and stays on record.
CREATE FUNCTION expense_final() RETURNS trigger LANGUAGE plpgsql AS $f$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.void_at IS NULL AND NEW.void_at IS NOT NULL AND length(NEW.void_reason) > 0
     AND to_jsonb(NEW) - 'void_at' - 'void_reason' - 'void_by' = to_jsonb(OLD) - 'void_at' - 'void_reason' - 'void_by' THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'expenses cannot be changed or deleted, only cancelled' USING ERRCODE = 'integrity_constraint_violation';
END $f$;
CREATE TRIGGER expenses_final BEFORE UPDATE OR DELETE ON expenses FOR EACH ROW EXECUTE FUNCTION expense_final();

-- Stock on hand is the sum of the stock records, kept by the database.
CREATE FUNCTION apply_stock_move() RETURNS trigger LANGUAGE plpgsql AS $f$
BEGIN
  UPDATE variants SET on_hand = on_hand + NEW.qty, stock_value_dh = stock_value_dh + NEW.value_dh
  WHERE id = NEW.variant_id RETURNING on_hand INTO NEW.after_qty;
  RETURN NEW;
END $f$;
CREATE TRIGGER stock_moves_apply BEFORE INSERT ON stock_moves FOR EACH ROW EXECUTE FUNCTION apply_stock_move();

CREATE FUNCTION guard_stock() RETURNS trigger LANGUAGE plpgsql AS $f$
BEGIN
  IF pg_trigger_depth() < 2 AND (NEW.on_hand <> OLD.on_hand OR NEW.stock_value_dh <> OLD.stock_value_dh) THEN
    RAISE EXCEPTION 'stock changes only through a stock record' USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  RETURN NEW;
END $f$;
CREATE TRIGGER variants_guard BEFORE UPDATE ON variants FOR EACH ROW EXECUTE FUNCTION guard_stock();
CREATE FUNCTION guard_new_variant() RETURNS trigger LANGUAGE plpgsql AS $f$
BEGIN
  IF NEW.on_hand <> 0 OR NEW.stock_value_dh <> 0 THEN
    RAISE EXCEPTION 'a new item starts with no stock' USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  RETURN NEW;
END $f$;
CREATE TRIGGER variants_new BEFORE INSERT ON variants FOR EACH ROW EXECUTE FUNCTION guard_new_variant();

-- When a sale or return is saved, what was paid must equal its total.
CREATE FUNCTION sale_is_settled() RETURNS trigger LANGUAGE plpgsql AS $f$
DECLARE paid bigint; lines bigint; disc bigint; tax bigint;
BEGIN
  SELECT coalesce(sum(amount_dh),0) INTO paid FROM payments WHERE sale_id = NEW.id AND kind = 'sale';
  SELECT coalesce(sum(line_dh),0), coalesce(sum(discount_dh),0), coalesce(sum(tax_dh),0) INTO lines, disc, tax FROM sale_lines WHERE sale_id = NEW.id;
  IF paid <> NEW.total_dh THEN RAISE EXCEPTION 'sale %: paid % of %', NEW.no, paid, NEW.total_dh USING ERRCODE = 'check_violation'; END IF;
  IF lines <> NEW.subtotal_dh OR disc <> NEW.discount_dh OR tax + NEW.delivery_tax_dh <> NEW.tax_dh THEN
    RAISE EXCEPTION 'sale %: lines do not add up', NEW.no USING ERRCODE = 'check_violation';
  END IF;
  RETURN NULL;
END $f$;
CREATE CONSTRAINT TRIGGER sales_settled AFTER INSERT ON sales DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION sale_is_settled();

CREATE FUNCTION return_is_settled() RETURNS trigger LANGUAGE plpgsql AS $f$
DECLARE back bigint; net bigint; tax bigint;
BEGIN
  SELECT coalesce(sum(amount_dh),0) INTO back FROM payments WHERE return_id = NEW.id AND kind = 'refund';
  SELECT coalesce(sum(net_dh),0), coalesce(sum(tax_dh),0) INTO net, tax FROM return_lines WHERE return_id = NEW.id;
  IF back <> -NEW.total_dh THEN RAISE EXCEPTION 'return %: refunded % of %', NEW.no, -back, NEW.total_dh USING ERRCODE = 'check_violation'; END IF;
  IF net <> NEW.net_dh OR tax > NEW.tax_dh THEN RAISE EXCEPTION 'return %: lines do not add up', NEW.no USING ERRCODE = 'check_violation'; END IF;
  RETURN NULL;
END $f$;
CREATE CONSTRAINT TRIGGER returns_settled AFTER INSERT ON returns DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION return_is_settled();
`,
  },
  {
    id: 2,
    name: "what each form already saved",
    sql: `
CREATE TABLE saves (
  key text PRIMARY KEY,
  print text NOT NULL,
  at timestamptz NOT NULL DEFAULT now()
);
`,
  },
  {
    id: 3,
    // Owner, 2026-12-31. A sentence someone has already reworded in the admin is left alone. VORQN publishes "TPU" alone.
    name: "VORQN ARMOR and ARMOR X on sale",
    sql: `
UPDATE products SET coming_soon = false, content_updated_on = DATE '2027-01-01', updated_at = now(),
  long_en = replace(long_en, 'ARMOR is coming soon to ABK, an appointed VORQN distributor in Qatar, with fitting at a partner centre in Doha. Ask about it on WhatsApp.',
    'ABK is an appointed VORQN distributor in Qatar. We supply ARMOR by the roll, or fitted to your car at a VORQN-approved partner centre in Doha for a fixed price.'),
  long_ar = replace(long_ar, 'ويتوفر فيلم ARMOR قريبًا لدى ABK، وهي موزّع معتمد لـ VORQN في قطر، مع التركيب في مركز شريك في الدوحة. اسأل عنه عبر واتساب.',
    'وABK موزّع معتمد لـ VORQN في قطر. نوفر فيلم ARMOR بالرول، أو مع التركيب على سيارتك في مركز شريك معتمد من VORQN في الدوحة بسعر ثابت.'),
  extra = replace(extra::text, '"Covestro TPU"', '"TPU"')::jsonb
WHERE slug = 'vorqn-armor-ppf';
UPDATE products SET coming_soon = false, content_updated_on = DATE '2027-01-01', updated_at = now(),
  long_en = replace(long_en, 'ARMOR\u00A0X is coming soon to ABK, an appointed VORQN distributor in Qatar, with fitting at a partner centre in Doha. Ask about it on WhatsApp.',
    'ABK is an appointed VORQN distributor in Qatar. We supply ARMOR\u00A0X by the roll, or fitted to your car at a VORQN-approved partner centre in Doha for a fixed price.'),
  long_ar = replace(long_ar, 'ويتوفر فيلم ARMOR\u00A0X قريبًا لدى ABK، وهي موزّع معتمد لـ VORQN في قطر، مع التركيب في مركز شريك في الدوحة. اسأل عنه عبر واتساب.',
    'وABK موزّع معتمد لـ VORQN في قطر. نوفر فيلم ARMOR\u00A0X بالرول، أو مع التركيب على سيارتك في مركز شريك معتمد من VORQN في الدوحة بسعر ثابت.'),
  extra = replace(extra::text, '"Lubrizol TPU"', '"TPU"')::jsonb
WHERE slug = 'vorqn-armor-x-ppf';
`,
  },
  {
    id: 4,
    // Owner, 2027-01-01: to the nearest riyal. A new database has no prices yet: it is filled from ppfPriceSeed.ts, which has the new ones.
    name: "installed PPF prices up 20%",
    sql: `
UPDATE ppf_prices SET price_dh = round(price_dh * 1.2 / 100) * 100, updated_at = now();
`,
  },
  {
    id: 5,
    // Owner, 2027-01-01: 5% off every price, rounded down to whole hundreds of riyals (a hundred riyals is 10,000 dirhams).
    name: "installed PPF prices down 5%, in whole hundreds",
    sql: `
UPDATE ppf_prices SET price_dh = greatest(1, floor(price_dh * 0.95 / 10000)) * 10000, updated_at = now();
`,
  },
];
