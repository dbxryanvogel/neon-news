import { PostItem } from './post-item'

const mockPosts = [
  {
    id: 1,
    rank: 1,
    title: 'Compiling Ruby to Machine Language',
    domain: 'patshaughnessy.net',
    points: 41,
    user: 'todsacerdoti',
    time: '1 hour ago',
    comments: 1,
  },
  {
    id: 2,
    rank: 2,
    title: 'Show HN: I built a synth for my daughter',
    domain: 'bitspieces.dev',
    points: 774,
    user: 'random_moonwalk',
    time: '8 hours ago',
    comments: 147,
  },
  {
    id: 3,
    rank: 3,
    title: 'Show HN: PrinceJS – 19,200 req/s Bun framework in 2.8 kB (built by a 13yo)',
    domain: 'princejs.vercel.app',
    points: 49,
    user: 'liprince1218',
    time: '1 hour ago',
    comments: 19,
  },
  {
    id: 4,
    rank: 4,
    title: '"One Student One Chip" Course Homepage',
    domain: 'oscc.cc',
    points: 37,
    user: 'camel-cat',
    time: '2 hours ago',
    comments: 9,
  },
  {
    id: 5,
    rank: 5,
    title: 'My stages of learning to be a socially normal person',
    domain: 'sashachapin.substack.com',
    points: 163,
    user: 'eattraw',
    time: '4 hours ago',
    comments: 64,
  },
  {
    id: 6,
    rank: 6,
    title: 'Project Gemini',
    domain: 'geminprotocol.net',
    points: 145,
    user: 'anaisdsis',
    time: '5 hours ago',
    comments: 87,
  },
  {
    id: 7,
    rank: 7,
    title: 'FreeMDU: Open-source Miele appliance diagnostic tools',
    domain: 'github.com/medusalix',
    points: 201,
    user: 'Medusalix',
    time: '7 hours ago',
    comments: 47,
  },
  {
    id: 8,
    rank: 8,
    title: 'An official atlas of North Korea',
    domain: 'cartographersrate.com',
    points: 120,
    user: 'specky',
    time: '2 hours ago',
    comments: 60,
  },
  {
    id: 9,
    rank: 9,
    title: 'Show HN: ESPectre – Motion detection based on Wi-Fi spectre analysis',
    domain: 'github.com/francescopace',
    points: 49,
    user: 'francescopace',
    time: '2 hours ago',
    comments: 7,
  },
  {
    id: 10,
    rank: 10,
    title: 'WeatherNext 2: Our most advanced weather forecasting model',
    domain: 'blog.google',
    points: 126,
    user: 'meatpatetech',
    time: '6 hours ago',
    comments: 48,
  },
]

export function PostsList() {
  return (
    <div className="bg-card">
      {mockPosts.map((post) => (
        <PostItem key={post.id} {...post} />
      ))}
    </div>
  )
}
