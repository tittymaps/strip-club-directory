import { cache } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'
import DancerProfileClient from './DancerProfileClient'

export const revalidate = 300

// false = only featured dancers show their Fansly handle as visible text / in the description
// true  = show it for every dancer
const SHOW_HANDLE_FOR_ALL = false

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
    const order: string[] = dancer.club_ids
    clubs = (data || []).sort((a: any, b: any) => order.indexOf(a.id) - order.indexOf(b.id))
  }
  return { dancer, clubs }
})

function getRole(clubs: any[]) {
  const isBarista = clubs.length > 0 && clubs.every((c: any) => c.nude_level === 'bikini' && c.bar_type === 'cafe')
  return isBarista ? 'Bikini Barista' : 'Dancer'
}

function getFanslyHandle(url?: string | null): string | null {
  if (!url) return null
  try {
    const seg = new URL(url).pathname.split('/').filter(Boolean)[0]
    if (!seg || seg.toLowerCase() === 'tittymaps') return null
    return seg
  } catch {
    return null
  }
}

function buildTitle(name: string, role: string, clubs: any[]) {
  const c = clubs[0]
  if (c) {
    const full = `${name} - ${role} at ${c.name}, ${c.city}, ${c.state} | TittyMaps`
    if (full.length <= 65) return full
    const short = `${name} - ${role} in ${c.city}, ${c.state} | TittyMaps`
    if (short.length <= 65) return short
  }
  return `${name} - ${role} | TittyMaps`
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const profile = await getProfile(params.id)
  if (!profile) return { title: 'Dancer not found | TittyMaps' }

  const { dancer, clubs } = profile
  const role = getRole(clubs)
  const title = buildTitle(dancer.stage_name, role, clubs)
  const where = clubs.slice(0, 3).map((c: any) => `${c.name} in ${c.city}, ${c.state}`).join(', ')
  const handle = getFanslyHandle(dancer.fansly_url)
  const showHandle = !!handle && (SHOW_HANDLE_FOR_ALL || dancer.is_featured)

  const description =
    `${dancer.stage_name} is a ${role.toLowerCase()} listed on TittyMaps.` +
    (where ? ` Ask for her at ${where}.` : '') +
    (showHandle ? ` Find her on Fansly as @${handle}.` : ' See photos and find her on Fansly.')

  return {
    title,
    description,
    alternates: { canonical: `https://tittymaps.com/dancers/${dancer.id}` },
    openGraph: {
      title,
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

  const { dancer, clubs } = profile
  const role = getRole(clubs)
  const handle = getFanslyHandle(dancer.fansly_url)

  const jsonLd: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: dancer.stage_name,
    url: `https://tittymaps.com/dancers/${dancer.id}`,
    jobTitle: role,
  }
  if (handle && handle.toLowerCase() !== String(dancer.stage_name).toLowerCase()) {
    jsonLd.alternateName = handle
  }
  if (clubs.length > 0) {
    jsonLd.worksFor = clubs.slice(0, 3).map((c: any) => ({
      '@type': 'Organization',
      name: c.name,
      address: {
        '@type': 'PostalAddress',
        addressLocality: c.city,
        addressRegion: c.state,
      },
    }))
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <DancerProfileClient dancer={dancer} clubs={clubs} />
    </>
  )
}
