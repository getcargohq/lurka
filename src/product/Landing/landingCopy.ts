export const navigation = [
  { label: 'How it works', href: '#how' },
  { label: 'This week’s launches', href: '/leaderboard' },
  { label: 'Use it from your agent', href: '#agent' },
  { label: 'FAQ', href: '#faq' }
];

export const questions = [
  {
    question: 'Does it post, follow or message anyone?',
    answer:
      'No. It reads public reposts, replies and quotes, and nothing else. Nobody is contacted, and nothing is posted for you.'
  },
  {
    question: 'Why not the people who liked the post?',
    answer: 'X keeps likes private, so nobody can read who liked a post.'
  },
  {
    question: 'How is "could buy" decided?',
    answer:
      'Each person is judged on their profile and what they wrote: their role, whether they could buy what you sell, and whether they showed real interest. Launch promoters are set aside after a look at their recent posts.'
  },
  {
    question: 'What does it cost?',
    answer:
      'The public summary is free. Signed in, the buyers list runs in your own Cargo workspace on your Cargo credits, and Cargo’s plan includes free credits to start.'
  },
  {
    question: 'Where does the data go?',
    answer:
      'Signed in, every person judged is kept as a record in your own Cargo workspace. The public page shows counts only, never a person.'
  }
];

export const footerColumns = [
  {
    title: 'Realreach',
    links: [
      { label: 'How it works', href: '#how' },
      { label: 'This week’s launches', href: '/leaderboard' },
      { label: 'Use it from your agent', href: '#agent' }
    ]
  },
  {
    title: 'Cargo',
    links: [
      { label: 'getcargo.io', href: 'https://getcargo.io', target: '_blank' },
      { label: 'Docs', href: 'https://docs.getcargo.io', target: '_blank' }
    ]
  }
];
