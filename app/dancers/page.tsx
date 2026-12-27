import type { Metadata } from 'next'
import { createClient } from '@supabase/supabase-js'
import DancersClient from './DancersClient'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Strip Club Dancers & Bikini Baristas | TittyMaps',
  description: 'Browse dancers and bikini baristas listed on TittyMaps. Search by name, club, city or state and find where they work.',
  alternates: { canonical: 'https://tittymaps.com/dancers' },
}

const supabase = createClient(
  'https://ssruvoxuwlksmbmubcfv.supabase.co',
  'sb_publishable_HpBo6b0DnC-J1B9LL0u26Q_wkkAIAEl'
)

export default async function DancersPage() {
  const [{ data: dancerData }, { data: clubData }] = await Promise.all([
    supabase
      .from('dancers')
      .select('id, stage_name, photo_url, photo_urls, is_featured, club_ids')
      .order('is_featured', { ascending: false }),
    supabase.from('clubs').select('id, name, city, state'),
  ])

  const dancers = (dancerData || []).map((d: any) => ({
    id: d.id,
    stage_name: d.stage_name,
    photo: d.photo_urls?.[0] || d.photo_url || null,
    is_featured: !!d.is_featured,
    club_ids: d.club_ids || [],
  }))

  return <DancersClient initialDancers={dancers} initialClubs={clubData || []} />
}
