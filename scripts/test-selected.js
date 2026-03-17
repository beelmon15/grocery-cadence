const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();
const supabase = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY);

async function main() {
  const { data: auth } = await supabase.auth.signInWithPassword({ email: 'brettmoncrief@gmail.com', password: 'Ladybacks33' });
  const userId = auth.user.id;

  const { data: items } = await supabase.from('cart_items').select('id').eq('user_id', userId).limit(1);
  if (!items || items.length === 0) { console.log('No cart items found'); return; }

  // Try setting status to 'selected'
  const { error } = await supabase.from('cart_items').update({ status: 'selected' }).eq('id', items[0].id);
  console.log('Update to selected:', error ? error.message : 'SUCCESS');

  if (!error) {
    await supabase.from('cart_items').update({ status: 'pending' }).eq('id', items[0].id);
    console.log('Reverted back to pending');
  }
}
main();
