export const person = {
  name: 'Abhijith M R',
  role: 'Backend and distributed systems engineer',
  intro: 'I build and run cloud systems that keep working when a part fails. Stop a worker and watch.',
  plainIntro: 'I build and run cloud systems that keep working when a part fails.',
  email: 'abhijithmr581@gmail.com',
  phone: '+91 80759 04194',
  place: 'Kochi, Kerala, India',
}

export const links = {
  github: 'https://github.com/AbhijithMR-403',
  linkedin: 'https://www.linkedin.com/in/abhijith-m-r-982b96237/',
  leetcode: 'https://leetcode.com/abhijithmr581/',
  hackerrank: 'https://www.hackerrank.com/profile/abhijithmr581',
  instagram: 'https://www.instagram.com/psycholuttapi/',
}

// One entry per stop after the first screen, in the order of STOPS in lib/journey.js.
export const chapters = [
  {
    id: 'work', side: 'left', title: 'I keep systems running in production',
    text: 'At Saasyway I release and maintain client applications, including their reverse proxies and process management. I work directly with clients in other countries.',
    facts: [['10+', 'applications deployed and maintained'], ['7+', 'international clients'], ['3', 'projects owned end to end']],
  },
  {
    id: 'webhooks', side: 'right', title: 'Webhooks and payments',
    text: 'At Saasyway I build pipelines that turn incoming webhooks into live analytics, and I connect payment providers to GoHighLevel.',
    groups: [
      ['Payments', 'Worldpay, Payrix Pro, ACH and eCheck, GIACT'],
      ['Audio', 'A backend that streams radio and transcribes it'],
    ],
  },
  {
    id: 'ctpaste', side: 'left', title: 'CTPaste',
    text: 'Type in one browser and the text appears in the other. Changes travel over WebSockets, so nobody has to refresh.',
    groups: [['Built with', 'Django Channels, Django REST Framework, React']],
    actions: [['Open CTPaste', 'https://ct-paste.vercel.app'], ['See the code', 'https://github.com/AbhijithMR-403/CTPaste']],
  },
  {
    id: 'navigo', side: 'right', title: 'NaviGo',
    text: 'A public transport app that lists the routes between two stops. Slow jobs run in the background, so requests do not have to wait for them.',
    groups: [
      ['Built with', 'PostgreSQL, Celery, Redis, Google Maps, AWS, Nginx'],
      ['Also built: nearperk', 'A FastAPI backend with async SQLAlchemy and several PostgreSQL schemas'],
      ['Also built: Falcon Traders', 'A stockyard app with customer records, a load-volume calculator, and payment and expense matching'],
    ],
    actions: [['See the NaviGo code', 'https://github.com/AbhijithMR-403/NaviGo']],
  },
  {
    id: 'ai', side: 'left', title: 'AI and hardware',
    text: 'I built a Bluetooth car around an ESP32, with motor control in C++ and the circuit wired on a breadboard. I also work with AI models and tools.',
    groups: [
      ['Language models', 'OpenAI, Google AI Studio, local models with Ollama'],
      ['Speech and audio', 'Rev AI, ACR Cloud'],
      ['Running and connecting models', 'ONNX Runtime, MCP servers'],
    ],
  },
  {
    id: 'experience', side: 'right', title: 'Experience',
    text: 'More than 3 years of hands-on work, including intensive project-based training.',
    jobs: [
      { role: 'Backend / Cloud Engineer', at: 'Saasyway, remote', when: 'Jun 2025 to now', text: 'Client backends, payment integrations and production releases, with up to 5 projects at a time.' },
      { role: 'Junior Backend Developer', at: 'Ordnungskraft Software, Navi Mumbai', when: 'Oct 2024 to May 2025', text: 'Worked on a platform that creates API endpoints and database schemas from metadata. Added role-based access with Casbin and Firebase.' },
      { role: 'Developer Intern', at: 'Brocamp, Kochi', when: 'May 2023 to Sep 2024', text: '16 months of project-based training in Python, backend systems and relational databases.' },
    ],
  },
  {
    id: 'skills', side: 'left', title: 'Skills',
    groups: [
      ['Languages', 'Python, SQL, JavaScript, Java, C, C++'],
      ['Backend', 'FastAPI, Litestar, Django, Django Channels, Celery, Redis, WebSockets, REST APIs, microservices'],
      ['Data', 'PostgreSQL, MongoDB, vector databases, SQLAlchemy, Alembic, SQLModel, Pandas, NumPy'],
      ['Cloud and delivery', 'AWS, Google Cloud, Azure, Docker, Terraform, Nginx, Gunicorn, CI/CD, Git'],
      ['Security', 'Role-based access, OAuth2, JWT, Pydantic validation'],
    ],
  },
  {
    id: 'community', side: 'right', title: 'Learning and community',
    text: 'I mentored more than 500 students during Code Onam, and I join tech communities in Kerala and across India.',
    groups: [
      ['Writing', '“Deploying Production Django Systems on AWS”, a guide on Medium'],
      ['Practice', '200+ LeetCode problems solved, HackerRank Gold Badge in Python'],
      ['Communities', 'GDG Cloud Kochi, CNCF Kochi, AWS Community Day, IndiaFOSS, TinkerSpace'],
      ['Education', 'Bachelor of Computer Applications, IGNOU, expected 2028'],
    ],
    actions: [['LeetCode profile', links.leetcode], ['HackerRank profile', links.hackerrank]],
  },
  { id: 'contact', side: 'left', title: 'Contact me', contact: true },
]

export const menu = [['Work', 'work'], ['Experience', 'experience'], ['Skills', 'skills'], ['Contact', 'contact']]
