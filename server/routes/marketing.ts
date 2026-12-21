import { Router } from 'express';
import { z } from 'zod';
import { getPublicSupabase } from '../lib/supabase.ts';

export const marketingRouter = Router();

marketingRouter.post('/newsletter', async (req, res) => {
  const parsed = z.object({ email: z.string().trim().email('Please enter a valid email address.') }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid email.' });
    return;
  }

  const supabase = getPublicSupabase();
  // Note: anon only has INSERT privilege (not UPDATE/SELECT), so duplicate unique email is handled gracefully.
  const { error } = await supabase.from('newsletter_subscribers').insert({ email: parsed.data.email.toLowerCase() });
  if (error && error.code !== '23505') {
    res.status(500).json({ error: error.message });
    return;
  }

  res.status(201).json({ message: 'Subscribed to SOLE Private Studio Dispatch.' });
});

marketingRouter.post('/contact', async (req, res) => {
  const parsed = z
    .object({
      name: z.string().trim().min(2, 'Please provide your name.'),
      email: z.string().trim().email('Please provide a valid email address.'),
      topic: z.string().trim().min(2, 'Please provide a subject.'),
      message: z.string().trim().min(10, 'Message must be at least 10 characters.'),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid contact form.' });
    return;
  }

  const supabase = getPublicSupabase();
  const { error } = await supabase.from('contact_messages').insert({
    name: parsed.data.name,
    email: parsed.data.email,
    topic: parsed.data.topic,
    message: parsed.data.message,
  });

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  res.status(201).json({ message: 'Message received. Our studio team replies within 24 hours.' });
});
