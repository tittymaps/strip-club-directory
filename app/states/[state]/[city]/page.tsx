import { createClient } from '@supabase/supabase-js'
import ProfileButton from '../../../components/ProfileButton'
import ScrollToTop from '../../../components/ScrollToTop'

export const revalidate = 0

const supabase = createClient(
  'https://ssruvoxuwlksmbmubcfv.supabase.co',
  'sb_publishable_HpBo6b0DnC-J1B9LL0u26Q_wkkAIAEl'
)

const STATE_NAMES: Record<string, string> = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California',
  CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', FL: 'Florida', GA: 'Georgia',
  HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa',
  KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
  MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri',
  MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey',
  NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio',
  OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina',
  SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont',
  VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
  DC: 'Washington D.C.'
}

const MONTH_YEAR = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

function is24Hours(hours: any): boolean {
  if (!hours) return false
  return Object.values(hours).some((h: any) =>
    typeof h === 'string' && h.toLowerCase().includes('24')
  )
}

function isLingerieStudio(club: any): boolean {
  return club.nude_level === 'full_nude' && club.bar_type === 'none' && is24Hours(club.hours)
}

function isBikiniCafe(club: any): boolean {
  return club.nude_level === 'bikini' && club.bar_type === 'cafe'
}

export default async function CityPage({ params }: { params: { state: string, city: string } }) {
  const stateCode = params.state.toUpperCase()
  const cityName = decodeURIComponent(params.city)
  const stateName = STATE_NAMES[stateCode] || stateCode

  const { data: clubData } = await supabase
    .from('clubs')
    .select('*')
    .eq('state', stateCode)
    .ilike('city', cityName)
    .order('is_featured', { ascending: false })
  const clubs = clubData || []

  const { data: dancerData } = await supabase
    .from('dancers')
    .select('*')
    .order('is_featured', { ascending: false })
  const clubIds = clubs.map((c: any) => c.id)
  const dancers = (dancerData || []).filter((d: any) =>
    d.club_ids?.some((id: string) => clubIds.includes(id))
  )

  const clubsWithDancers = new Set<string>()
  dancers.forEach((d: any) => d.club_ids?.forEach((id: string) => clubsWithDancers.add(id)))

  // Count of dancers with the featured badge at each club (used for ranking)
  const featuredDancerCount: Record<string, number> = {}
  dancers.forEach((d: any) => {
    if (d.is_featured) {
      d.club_ids?.forEach((id: string) => {
        featuredDancerCount[id] = (featuredDancerCount[id] || 0) + 1
      })
    }
  })

  // Clubs with featured dancers first (more featured dancers ranks higher),
  // then featured clubs, then everything else in its existing order
  const sortedClubs = [...clubs].sort((a: any, b: any) => {
    const fa = featuredDancerCount[a.id] || 0
    const fb = featuredDancerCount[b.id] || 0
    if (fa !== fb) return fb - fa
    if (!!a.is_featured !== !!b.is_featured) return a.is_featured ? -1 : 1
    return 0
  })

  const bikiniCafeCount = clubs.filter(isBikiniCafe).length
  const lingerieCount = clubs.filter(isLingerieStudio).length
  const stripClubs = clubs.filter(c => !isBikiniCafe(c) && !isLingerieStudio(c))
  const stripClubCount = stripClubs.length
  const fullNudeCount = stripClubs.filter(c => c.nude_level === 'full_nude').length
  const toplessCount = stripClubs.filter(c => c.nude_level === 'topless').length
  const bikiniCount = stripClubs.filter(c => c.nude_level === 'bikini').length
  const fullBarCount = stripClubs.filter(c => c.bar_type === 'full_bar').length
  const byobCount = stripClubs.filter(c => c.bar_type === 'byob').length
  const noBarCount = stripClubs.filter(c => c.bar_type === 'none').length
  const alcoholClubs = clubs.filter(c => c.bar_type === 'full_bar' || c.bar_type === 'byob')

  const topClubs = sortedClubs.slice(0, 5)

  const faqSchema = clubs.length > 0 ? {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": `What are the best strip clubs in ${cityName}, ${stateCode}?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `The top-rated strip clubs in ${cityName}, ${stateName} on TittyMaps include ${topClubs.map(c => c.name).join(', ')}.`
        }
      },
      {
        "@type": "Question",
        "name": `Are strip clubs in ${cityName}, ${stateCode} full nude or topless?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `${cityName} has ${fullNudeCount} full nude club${fullNudeCount === 1 ? '' : 's'}, ${toplessCount} topless club${toplessCount === 1 ? '' : 's'}${bikiniCount > 0 ? `, and ${bikiniCount} bikini club${bikiniCount === 1 ? '' : 's'}` : ''}${bikiniCafeCount > 0 ? `, plus ${bikiniCafeCount} bikini coffee shop${bikiniCafeCount === 1 ? '' : 's'}` : ''}${lingerieCount > 0 ? `, and ${lingerieCount} lingerie modeling studio${lingerieCount === 1 ? '' : 's'}` : ''}. Full nude clubs typically do not serve alcohol due to local regulations, while topless clubs often have a full bar.`
        }
      },
      {
        "@type": "Question",
        "name": `Which strip clubs in ${cityName}, ${stateCode} serve alcohol?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": alcoholClubs.length > 0
            ? `${alcoholClubs.length} club${alcoholClubs.length === 1 ? '' : 's'} in ${cityName} serve alcohol: ${alcoholClubs.map(c => c.name).join(', ')}.`
            : `Clubs in ${cityName} do not currently list alcohol service. Check individual club pages for BYOB policies.`
        }
      }
    ]
  } : null

  return (
    <div style={{ background: '#0D0F1E', minHeight: '100vh', color: 'white', fontFamily: 'sans-serif', paddingBottom: 80 }}>

      {faqSchema && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      )}

      <div style={{ background: '#0D0F1E', borderBottom: '1px solid #1e2140', padding: '10px 16px', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
        <a href="/states" style={{ position: 'absolute', left: 16, background: 'transparent', border: '1px solid #3a3d60', borderRadius: 20, color: '#8890c0', padding: '5px 12px', fontSize: 12, cursor: 'pointer', textDecoration: 'none' }}>← Back</a>
        <img src="/logo-text.png" alt="TittyMaps.com" style={{ height: 60, objectFit: 'contain' }} />
        <ProfileButton />
      </div>

      <div style={{ padding: '16px 16px 8px' }}>
        <h1 style={{ color: 'white', fontSize: 22, fontWeight: 700, margin: '0 0 4px' }}>Strip Clubs in {cityName}, {stateCode} — Full Directory</h1>
        <p style={{ color: '#8890c0', fontSize: 13, margin: 0 }}>
          {stateName}
          {stripClubCount > 0 ? ` · ${stripClubCount} strip club${stripClubCount === 1 ? '' : 's'}` : ''}
          {bikiniCafeCount > 0 ? ` · ${bikiniCafeCount} bikini coffee shop${bikiniCafeCount === 1 ? '' : 's'}` : ''}
          {lingerieCount > 0 ? ` · ${lingerieCount} lingerie studio${lingerieCount === 1 ? '' : 's'}` : ''}
          {dancers.length > 0 ? ` · ${dancers.length} featured dancer${dancers.length === 1 ? '' : 's'}` : ''}
        </p>
      </div>

      {clubs.length > 0 && (
        <div style={{ padding: '8px 16px 0' }}>
          <div style={{ background: '#131629', borderRadius: 12, border: '1px solid #1e2140', padding: 16 }}>
            <p style={{ color: '#ccc', fontSize: 14, lineHeight: 1.6, margin: '0 0 14px' }}>
              TittyMaps lists {stripClubCount > 0 ? `${stripClubCount} strip club${stripClubCount === 1 ? '' : 's'}` : ''}
              {bikiniCafeCount > 0 ? `${stripClubCount > 0 ? ', ' : ''}${bikiniCafeCount} bikini coffee shop${bikiniCafeCount === 1 ? '' : 's'}` : ''}
              {lingerieCount > 0 ? `${stripClubCount > 0 || bikiniCafeCount > 0 ? ', and ' : ''}${lingerieCount} lingerie modeling studio${lingerieCount === 1 ? '' : 's'}` : ''}
              {' '}in {cityName}, {stateName}. Updated {MONTH_YEAR}.
            </p>

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <tbody>
                {stripClubCount > 0 && (
                  <tr style={{ borderBottom: '1px solid #1e2140' }}>
                    <td style={{ padding: '8px 0', color: '#8890c0' }}>Strip clubs in {cityName}</td>
                    <td style={{ padding: '8px 0', color: 'white', textAlign: 'right', fontWeight: 600 }}>{stripClubCount}</td>
                  </tr>
                )}
                {bikiniCafeCount > 0 && (
                  <tr style={{ borderBottom: '1px solid #1e2140' }}>
                    <td style={{ padding: '8px 0', color: '#8890c0' }}>🧋 Bikini coffee shops</td>
                    <td style={{ padding: '8px 0', color: 'white', textAlign: 'right', fontWeight: 600 }}>{bikiniCafeCount}</td>
                  </tr>
                )}
                {lingerieCount > 0 && (
                  <tr style={{ borderBottom: '1px solid #1e2140' }}>
                    <td style={{ padding: '8px 0', color: '#8890c0' }}>💋 Lingerie modeling studios</td>
                    <td style={{ padding: '8px 0', color: 'white', textAlign: 'right', fontWeight: 600 }}>{lingerieCount}</td>
                  </tr>
                )}
                {fullNudeCount > 0 && (
                  <tr style={{ borderBottom: '1px solid #1e2140' }}>
                    <td style={{ padding: '8px 0', color: '#8890c0' }}>🐱 Full nude</td>
                    <td style={{ padding: '8px 0', color: 'white', textAlign: 'right', fontWeight: 600 }}>{fullNudeCount}</td>
                  </tr>
                )}
                {toplessCount > 0 && (
                  <tr style={{ borderBottom: '1px solid #1e2140' }}>
                    <td style={{ padding: '8px 0', color: '#8890c0' }}>🍒 Topless</td>
                    <td style={{ padding: '8px 0', color: 'white', textAlign: 'right', fontWeight: 600 }}>{toplessCount}</td>
                  </tr>
                )}
                {bikiniCount > 0 && (
                  <tr style={{ borderBottom: '1px solid #1e2140' }}>
                    <td style={{ padding: '8px 0', color: '#8890c0' }}>👙 Bikini</td>
                    <td style={{ padding: '8px 0', color: 'white', textAlign: 'right', fontWeight: 600 }}>{bikiniCount}</td>
                  </tr>
                )}
                {fullBarCount > 0 && (
                  <tr style={{ borderBottom: '1px solid #1e2140' }}>
                    <td style={{ padding: '8px 0', color: '#8890c0' }}>🍾 Full bar</td>
                    <td style={{ padding: '8px 0', color: 'white', textAlign: 'right', fontWeight: 600 }}>{fullBarCount}</td>
                  </tr>
                )}
                {byobCount > 0 && (
                  <tr style={{ borderBottom: '1px solid #1e2140' }}>
                    <td style={{ padding: '8px 0', color: '#8890c0' }}>🍺 BYOB</td>
                    <td style={{ padding: '8px 0', color: 'white', textAlign: 'right', fontWeight: 600 }}>{byobCount}</td>
                  </tr>
                )}
                {noBarCount > 0 && (
                  <tr>
                    <td style={{ padding: '8px 0', color: '#8890c0' }}>❌ No bar</td>
                    <td style={{ padding: '8px 0', color: 'white', textAlign: 'right', fontWeight: 600 }}>{noBarCount}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {topClubs.length > 0 && (
        <div style={{ padding: '16px 16px 0' }}>
          <h2 style={{ color: 'white', fontSize: 17, fontWeight: 700, margin: '0 0 8px' }}>What are the best strip clubs in {cityName}, {stateCode}?</h2>
          <p style={{ color: '#ccc', fontSize: 13, lineHeight: 1.6, marginBottom: 10 }}>
            The top-rated venues in {cityName} based on featured status and reviews are:
          </p>
          <ol style={{ color: '#ccc', fontSize: 13, lineHeight: 1.8, paddingLeft: 20, margin: 0 }}>
            {topClubs.map(club => (
              <li key={club.id}>
                <a href={`/clubs/${club.id}`} style={{ color: '#7ab8ff', textDecoration: 'underline' }}>
                  {club.name}
                </a>
                {isBikiniCafe(club) ? ' (bikini coffee shop)' : isLingerieStudio(club) ? ' (lingerie modeling studio)' : ''}
              </li>
            ))}
          </ol>
        </div>
      )}

      {clubs.length > 0 && (
        <div style={{ padding: '16px 16px 0' }}>
          <h2 style={{ color: 'white', fontSize: 17, fontWeight: 700, margin: '0 0 8px' }}>Are strip clubs in {cityName}, {stateCode} full nude or topless?</h2>
          <p style={{ color: '#ccc', fontSize: 13, lineHeight: 1.6, margin: 0 }}>
            {cityName} has {fullNudeCount} full nude club{fullNudeCount === 1 ? '' : 's'}, {toplessCount} topless club{toplessCount === 1 ? '' : 's'}{bikiniCount > 0 ? `, and ${bikiniCount} bikini club${bikiniCount === 1 ? '' : 's'}` : ''}{bikiniCafeCount > 0 ? `, plus ${bikiniCafeCount} bikini coffee shop${bikiniCafeCount === 1 ? '' : 's'}` : ''}{lingerieCount > 0 ? `, and ${lingerieCount} lingerie modeling studio${lingerieCount === 1 ? '' : 's'}` : ''}. In most states, full nude clubs are restricted from serving alcohol, so they&apos;re often BYOB or no-bar venues, while topless clubs are more likely to have a full bar since they fall under standard liquor licensing rules.
          </p>
        </div>
      )}

      {clubs.length > 0 && (
        <div style={{ padding: '16px 16px 0' }}>
          <h2 style={{ color: 'white', fontSize: 17, fontWeight: 700, margin: '0 0 8px' }}>Which {cityName} strip clubs serve alcohol?</h2>
          <p style={{ color: '#ccc', fontSize: 13, lineHeight: 1.6, marginBottom: alcoholClubs.length > 0 ? 10 : 0 }}>
            {alcoholClubs.length > 0
              ? `${alcoholClubs.length} club${alcoholClubs.length === 1 ? '' : 's'} in ${cityName} serve alcohol:`
              : `Clubs in ${cityName} do not currently list alcohol service. Check individual club pages for BYOB policies.`}
          </p>
          {alcoholClubs.length > 0 && (
            <ul style={{ color: '#ccc', fontSize: 13, lineHeight: 1.8, paddingLeft: 20, margin: 0 }}>
              {alcoholClubs.map(club => (
                <li key={club.id}>
                  <a href={`/clubs/${club.id}`} style={{ color: '#7ab8ff', textDecoration: 'underline' }}>
                    {club.name}
                  </a>
                  {' '}({club.bar_type === 'full_bar' ? 'full bar' : 'BYOB'})
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div style={{ padding: '20px 16px 8px' }}>
        <div style={{ color: '#8890c0', fontSize: 11, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1 }}>All Clubs</div>
        {clubs.length === 0 ? (
          <div style={{ background: '#131629', borderRadius: 12, border: '1px solid #1e2140', padding: 28, textAlign: 'center', marginBottom: 16 }}>
            <div style={{ color: '#8890c0', fontSize: 14 }}>No clubs found in {cityName}</div>
          </div>
        ) : (
          <div className="state-clubs-grid">
            {sortedClubs.map(club => (
          <a key={club.id}
            href={`/clubs/${club.id}`}
            style={{
              background: '#131629', borderRadius: 12, marginBottom: 8, padding: 12,
              border: `1px solid ${club.is_featured ? '#FFD700' : clubsWithDancers.has(club.id) ? '#FF2D78' : '#1e2140'}`,
              display: 'flex', gap: 10, alignItems: 'flex-start', cursor: 'pointer',
              textDecoration: 'none', color: 'inherit'
            }}>
            <div style={{ width: 48, height: 48, borderRadius: 10, background: club.is_featured ? '#2a1f00' : '#1a1530', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>
              {club.photo_url
                ? <img src={`${club.photo_url}?width=250&quality=70`} alt={club.name} loading="lazy" width={48} height={48} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                : (club.is_featured ? '🌟' : '💜')
              }
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 2 }}>{club.name}</div>
              <div style={{ color: '#8890c0', fontSize: 11, marginBottom: 6 }}>{club.city}, {club.state}</div>
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                {club.is_featured && <span style={{ background: '#3d3000', color: '#FFD700', border: '1px solid #FFD700', borderRadius: 20, padding: '2px 8px', fontSize: 10 }}>★ Featured</span>}
                {clubsWithDancers.has(club.id) && <span style={{ background: '#3d1a2e', color: '#FF2D78', border: '1px solid #FF2D78', borderRadius: 20, padding: '2px 8px', fontSize: 10 }}>💃</span>}
                {isBikiniCafe(club)
                  ? <span style={{ background: '#1a2a3d', color: '#7ab8ff', border: '1px solid #3a7acd', borderRadius: 20, padding: '2px 8px', fontSize: 10 }}>🧋 Bikini Coffee</span>
                  : isLingerieStudio(club)
                  ? <span style={{ background: '#2a1a2e', color: '#cc88ff', border: '1px solid #9944cc', borderRadius: 20, padding: '2px 8px', fontSize: 10 }}>💋 Lingerie Studio</span>
                  : <>
                    <span style={{ background: '#3d1a2e', color: '#FF2D78', border: '1px solid #FF2D78', borderRadius: 20, padding: '2px 8px', fontSize: 10 }}>
                      {club.nude_level === 'full_nude' ? '🐱 Full nude' : club.nude_level === 'bikini' ? '👙 Bikini' : '🍒 Topless'}
                    </span>
                    <span style={{ background: club.bar_type === 'none' ? '#2e1a1a' : '#1a2a3d', color: club.bar_type === 'none' ? '#ff6b6b' : '#7ab8ff', border: `1px solid ${club.bar_type === 'none' ? '#ff4444' : '#3a7acd'}`, borderRadius: 20, padding: '2px 8px', fontSize: 10 }}>
                      {club.bar_type === 'full_bar' ? '🍾 Full bar' : club.bar_type === 'byob' ? '🍺 BYOB' : '❌ No bar'}
                    </span>
                  </>
                }
              </div>
            </div>
         </a>
        ))}
          </div>
        )}
      </div>

      {dancers.length > 0 && (
        <div style={{ padding: '8px 16px' }}>
          <div style={{ color: '#8890c0', fontSize: 11, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1 }}>Featured Dancers in {cityName}</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }} className="dancers-grid">
            {dancers.map(dancer => {
              const photo = dancer.photo_urls?.[0] || dancer.photo_url
              return (
                <a key={dancer.id}
                  href={`/dancers/${dancer.id}`}
                  style={{ borderRadius: 12, overflow: 'hidden', cursor: 'pointer', position: 'relative', aspectRatio: '3/4', background: '#131629', border: `1px solid ${dancer.is_featured ? '#FFD700' : '#1e2140'}`, textDecoration: 'none', display: 'block' }}>
                  {photo
                    ? <img src={`${photo}?width=250&quality=70`} alt={dancer.stage_name} loading="lazy" width={250} height={333} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40 }}>💃</div>
                  }
                  <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'linear-gradient(transparent, rgba(0,0,0,0.9))', padding: '20px 10px 10px' }}>
                    <div style={{ color: 'white', fontSize: 13, fontWeight: 600 }}>{dancer.stage_name}</div>
                    {dancer.is_featured && <div style={{ color: '#FFD700', fontSize: 10 }}>★ Featured</div>}
                  </div>
                </a>
              )
            })}
          </div>
        </div>
      )}

      <div style={{ padding: '8px 16px 0' }}>
        <div style={{ background: '#131629', borderRadius: 12, border: '1px solid #1e2140', padding: 20 }}>
          <div style={{ color: 'white', fontSize: 15, fontWeight: 600, marginBottom: 8 }}>Browse More</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <a href={`/strip-clubs-near/${cityName.toLowerCase().replace(/\s+/g, '-')}-${stateCode.toLowerCase()}`} style={{ color: '#FF2D78', fontSize: 13, textDecoration: 'none' }}>→ Strip clubs within 50 miles of {cityName}</a>
            <a href={`/states/${stateCode.toLowerCase()}`} style={{ color: '#FF2D78', fontSize: 13, textDecoration: 'none' }}>→ All strip clubs in {stateName}</a>
            <a href="/clubs" style={{ color: '#FF2D78', fontSize: 13, textDecoration: 'none' }}>→ Browse all clubs nationwide</a>
            <a href="/states" style={{ color: '#FF2D78', fontSize: 13, textDecoration: 'none' }}>→ Browse by state</a>
          </div>
        </div>
      </div>
      <ScrollToTop />
    </div>
  )
}
