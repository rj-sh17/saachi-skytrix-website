// The title and description Google shows for each page.
const NAME = 'Saachi Skytrix Solutions, Batala';
const PAGES = {
  '/': ['Computer courses, digital services and nanny training in Batala | Saachi Skytrix Solutions', 'Computer training centre on Aliwal Road, Batala. DCA, Tally, Excel, programming, digital marketing and AI courses, LPU distance education help and nanny training.'],
  '/services': ['Services', 'Form filling, Aadhaar help, printing, design, video editing, websites, B.Ed. files and travel bookings on Aliwal Road, Batala.'],
  '/courses': ['Computer courses and fees', 'Compare courses, duration and fees: basic computer, DCA, Tally Prime, Excel, Python, React, digital marketing, AI and nanny training in Batala.'],
  '/nanny-training': ['Nanny training courses', '6 month and 1 year nanny training courses in Batala, with classroom teaching and practical training.'],
  '/lpu-distance-education': ['LPU distance education help', 'Help with LPU distance education in Batala: BA, B.Com, BBA, BCA, B.Sc. IT, MA, MBA and more. DEB-ID, form and documents.'],
  '/verify': ['Check a certificate', 'Check whether a certificate from Saachi Skytrix Solutions is genuine.'],
  '/staff': ['Our staff', 'Meet the team at Saachi Skytrix Solutions, Batala.'],
  '/gallery': ['Gallery', 'Photos of the centre, classes and events.'],
  '/about': ['About us', 'About Saachi Skytrix Solutions, a computer training centre in Batala, Punjab.'],
  '/contact': ['Contact and directions', 'Address, phone, WhatsApp, open hours and directions for Saachi Skytrix Solutions, Aliwal Road, Batala.'],
  '/privacy': ['Privacy', 'What information this website keeps and why.'],
};
// Google Analytics is never loaded on these pages, because they show student details.
export const isPrivate = path => /^\/(admin|student|setup|print|verify)(\/|\?|#|$)/.test(path);

export function meta(path, data, site) {
  const c = path.startsWith('/courses/') && data.courses.find(c => '/courses/' + c.slug === path);
  if (c) {
    const facts = [c.duration, c.fee ? `₹${c.fee.toLocaleString('en-IN')}` : ''].filter(Boolean).join(', ');
    return { title: `${/course|training/i.test(c.name) ? c.name : c.name + ' course'} in Batala | Saachi Skytrix Solutions`, description: `${c.name}${facts ? ` (${facts})` : ''} at Saachi Skytrix Solutions, Batala. ${c.topics}.`.slice(0, 300),
      schema: { '@context': 'https://schema.org', '@type': 'Course', name: c.name, description: c.topics, provider: { '@type': 'EducationalOrganization', name: 'Saachi Skytrix Solutions', sameAs: site } } };
  }
  if (PAGES[path]) {
    const [t, description] = PAGES[path];
    return { title: path === '/' ? t : `${t} | ${NAME}`, description, schema: path === '/' || path === '/contact' ? { '@context': 'https://schema.org', '@type': 'EducationalOrganization', name: 'Saachi Skytrix Solutions', url: site, logo: site + '/logo.png',
      telephone: data.site.phone, email: data.site.email, address: { '@type': 'PostalAddress', streetAddress: (data.site.address || '').replace(/\s*\n/g, ' '), addressLocality: 'Batala', addressRegion: 'Punjab', postalCode: '143505', addressCountry: 'IN' } } : null };
  }
  if (/^\/(admin|student|setup|print)(\/|$)/.test(path)) return { title: NAME, description: 'Portal', private: true };
  return { title: `Page not found | ${NAME}`, description: 'This page does not exist.', status: 404 };
}
