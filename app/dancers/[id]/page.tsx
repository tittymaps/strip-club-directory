import { cache } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'
import DancerProfileClient from './DancerProfileClient'

export const revalidate = 300

const supabase = createClient(
  'https://ssruvoxuwlksmbmubcfv.supabase.co',
  'sb_publishable_HpBo6b0DnC-J1B9LL0u26Q_wkkAIAEl'
)

const getProfile = cache(async (id: string) => {
  const { data: dancer } = await supabase
    .from('dancers')
    .select('id, stage_name, is_featured, fansly_url, photo_url, photo_urls, club_ids')
    .eq('id', id)
    .maybeSingle()
  if (!dancer) return null

  let clubs: any[] = []
  if (dancer.club_ids?.length) {
    const { data } = await supabase
      .from('clubs')
      .select('id, name, city, state, nude_level, bar_type')
      .in('id', dancer.club_ids)
    clubs = data || []
  }
  return { dancer, clubs }
}

)

function getRole(clubs: any[]) {
  const isBarista = clubs.length > 0 && clubs.every((c: any) => c.nude_level === 'bikini' && c.bar_type === 'cafe')
  return isBarista ? 'Bikini Barista' : 'Dancer'
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const profile = await getProfile(params.id)
  if (!profile) return { title: 'Dancer not found | TittyMaps' }

  const { dancer, clubs } = profile
  const role = getRole(clubs)
  const where = clubs.slice(0, 3).map((c: any) => `${c.name} in ${c.city}, ${c.state}`).join(', ')
  const description = where
    ? `${dancer.stage_name} is a ${role.toLowerCase()} listed on TittyMaps. Ask for her at ${where}. See photos and find her on Fansly.`
    : `${dancer.stage_name} is a ${role.toLowerCase()} listed on TittyMaps. See photos and find her on Fansly.`

  return {
    title: `${dancer.stage_name} - ${role} | TittyMaps`,
    description,
    alternates: { canonical: `https://tittymaps.com/dancers/${dancer.id}` },
    openGraph: {
      title: `${dancer.stage_name} - ${role} | TittyMaps`,
      description,
      url: `https://tittymaps.com/dancers/${dancer.id}`,
      siteName: 'TittyMaps',
      type: 'profile',
    },
  }
}

export default async function DancerPage({ params }: { params: { id: string } }) {
  const profile = await getProfile(params.id)
  if (!profile) notFound()

  return <DancerProfileClient dancer={profile.dancer} clubs={profile.clubs} />
}
