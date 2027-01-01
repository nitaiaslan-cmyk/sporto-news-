
import { createClient } from
'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';

const SUPABASE_URL = 'https://zylbnfzkldsiizlnhmnw.supabase.co';

const SUPABASE_KEY = 'sb_publishable_i_brGqn29MLgpP-kroWHFQ_hDz_nZw2';

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);
