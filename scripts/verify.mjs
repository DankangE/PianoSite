import { existsSync, readFileSync } from 'node:fs'
import { about, blog, campuses, fees, hero, nav, programs, site, stories } from '../src/model.ts'

const problems = []
const check = (ok, message) => ok || problems.push(message)

for (const c of campuses) {
  check(/^0\d{1,2}-\d{3,4}-\d{4}$/.test(c.phone), `${c.name} 전화번호 형식: ${c.phone}`)
  check(!c.kakao || /^https:\/\/pf\.kakao\.com\/_\w+$/.test(c.kakao), `${c.name} 카카오 채널 주소: ${c.kakao}`)
  check(
    /^https:\/\/(place\.map\.kakao\.com\/\d+|map\.naver\.com\/p\/entry\/place\/\d+)$/.test(c.map.href),
    `${c.name} 지도 링크: ${c.map.href}`,
  )
  check(c.schools.length > 0, `${c.name} 가까운 학교가 비었습니다`)
  check(c.path === `/${c.id}`, `${c.name} 페이지 주소는 /${c.id}여야 합니다: ${c.path}`)
  check(c.title.startsWith(`${c.name} | `), `${c.name} 페이지 제목은 학원 이름으로 시작해야 합니다: ${c.title}`)
  const { days, opens, closes } = c.hours
  check(days.length > 0 && /^\d{2}:\d{2}$/.test(opens) && /^\d{2}:\d{2}$/.test(closes) && opens < closes, `${c.name} 운영 시간: ${opens}-${closes}`)
}

const feeCampus = campuses.find((c) => c.id === fees.campusId)
check(feeCampus && fees.path.startsWith(`${feeCampus.path}/`), `강습비 페이지 주소: ${fees.path}`)
check(fees.title.startsWith(`${feeCampus?.name} `), `강습비 페이지 제목은 학원 이름으로 시작해야 합니다: ${fees.title}`)
check(fees.title.includes('참고용'), '강습비 페이지 제목에 참고용 표시가 없습니다')
check(fees.rows.length > 0, '강습비 표가 비었습니다')
for (const r of fees.rows) check(/^\d+만원$/.test(r.fee) && /^\d+시간( \d+분)?$/.test(r.hours), `강습비 형식: ${r.course} ${r.hours} ${r.fee}`)
for (const d of [fees.asOf, fees.checked]) check(/^\d{4}-\d{2}-\d{2}$/.test(d), `강습비 날짜 형식: ${d}`)
check(fees.source.href.startsWith('https://academy.kbizin.com/'), `강습비 출처 링크: ${fees.source.href}`)
check(new Set(campuses.map((c) => c.id)).size === campuses.length, '학원 id가 겹칩니다')

for (const s of stories) {
  check(/^\d{4}-\d{2}-\d{2}$/.test(s.date), `${s.title} 날짜 형식: ${s.date}`)
  check(s.href.startsWith(`${blog}/`), `${s.title} 링크가 블로그 글이 아닙니다`)
}
const dates = stories.map((s) => s.date)
check(
  dates.every((d, i) => i === 0 || dates[i - 1] >= d),
  '소식은 최신순이어야 합니다',
)

for (const x of [...programs, ...stories]) check(!x.photo || x.alt, `사진 설명(alt)이 없습니다: ${x.title}`)
for (const word of ['구의음악학원', '린피아노', '음악학원']) check(site.title.includes(word), `첫 화면 제목에 '${word}'가 없습니다`)
check(!site.naverVerification || /^[\w-]+$/.test(site.naverVerification), `네이버 확인 코드 형식: ${site.naverVerification}`)

const photos = [hero, about, ...programs, ...stories]
  .flatMap((x) => (x.photo ? [x.photo] : []))
  .concat(campuses.map((c) => c.map.image))
for (const p of photos) check(existsSync(new URL(`../public${p}`, import.meta.url)), `사진 없음: ${p}`)

check(nav.at(-1)?.id === 'contact', '마지막 메뉴는 상담이어야 합니다')

const copy =
  readFileSync(new URL('../src/model.ts', import.meta.url), 'utf8') +
  readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const formal = copy.match(/[가-힣]*(습니다|입니다|합니다)/g)
check(!formal, `문안은 해요체로 씁니다: ${formal?.join(', ')}`)

if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log(`ok: 학원 ${campuses.length}, 수업 ${programs.length}, 소식 ${stories.length}, 사진 ${photos.length}`)
