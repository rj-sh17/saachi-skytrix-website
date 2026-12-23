// Words on the public pages that rarely change. Courses, staff, photos and contact details come from the database instead.

// [name, short text, what is included, icon path, button text, button link]
export const SERVICES = [
['Computer courses','Basic to advanced, taught in a practical lab.',['Basic computers and typing','Advanced Excel and MS Office','Tally Prime and accounting','DCA, 6 months or 1 year','Digital marketing and artificial intelligence','Python, React, Angular, .NET and full stack'],'M5 8h30v20H5zM14 35h12M20 28v7','View courses','/courses'],
['Internet and online services','Forms and applications filled for you.',['Job application forms','Passport, PAN and voter ID applications','Cyber cafe access'],'M20 5a15 15 0 1 0 0 30 15 15 0 0 0 0-30M5 20h30M20 5q-12 15 0 30M20 5q12 15 0 30'],
['Aadhaar card services','Help with corrections, updates and printouts.',['Address correction on the UIDAI website','Form and appointment help for name and date of birth corrections','Guidance on mobile number updates','Aadhaar download and print','PVC Aadhaar card order'],'M4 9h32v22H4zM14 15a3.5 3.5 0 1 0 .1 0M8 27q0-5 6-5t6 5M24 16h8M24 21h8M24 26h5'],
['LPU distance education','BA, B.Com, BBA, BCA, B.Sc. IT, MA, MBA and more.',['Degree and diploma courses from home','Help choosing a programme','DEB-ID and application form help','Document scanning and upload','Help with regular LPU admission too'],'M3 15 20 7l17 8-17 8zM10 19v9q10 7 20 0v-9M37 15v11','See LPU programmes','/lpu-distance-education'],
['Print, scan and lamination','Colour and black and white, single or bulk.',['Colour and black and white prints','Document scanning','Lamination and photocopies','Passport size photos'],'M11 14V5h18v9M11 28H5V14h30v14h-6M11 23h18v12H11z'],
['Graphic and logo design','Logos, posters, cards and banners.',['Business logos','Social media posts','Flex banners and posters','Business and ID cards'],'m6 34 3-10L27 6l7 7-18 18zM23 10l7 7'],
['Video and photo editing','Retouching, events and short videos.',['Photo retouching','Background removal','YouTube video editing','Event highlights and reels'],'M5 10h22v20H5zM27 17l8-5v16l-8-5'],
['Website design','Sites that work well on a phone.',['Business websites','Landing pages','Domain and hosting setup','Website maintenance'],'M5 7h30v26H5zM5 14h30M10 20h9v8h-9zM23 20h7M23 26h7'],
['B.Ed. files and models','Practical files, charts and models.',['Practical files','Lesson plan files','Teaching models and charts','Spiral and hard binding'],'M20 10q-7-5-15-3v24q8-2 15 3 7-5 15-3V7q-8-2-15 3zM20 10v24'],
['Travel bookings','Train, air, hotel and holiday bookings.',['Train tickets','Domestic and international flights','Hotel bookings','Holiday packages'],'M4 22l32-15-8 27-7-10zM21 24 36 7'],
['Nanny training courses','Learn childcare in 6 months or 1 year.',['6 month nanny course','1 year nanny course','Different syllabus for each course','Certificate after completion'],'M5 17h26a13 13 0 0 1-26 0zM18 17V5a13 13 0 0 1 13 12M12 34a2 2 0 1 0 .1 0M25 34a2 2 0 1 0 .1 0M31 17l4-6','See nanny courses','/nanny-training']];

export const SECTIONS = [['office', 'Computer and office'], ['dev', 'Programming and web development'], ['design', 'Design, marketing and AI'], ['nanny', 'Nanny training']];

// From lpude.in, checked on 22 Dec 2026. Check it again each admission session.
export const LPU = {'Bachelor degrees':['BA','B.Com','BBA','BCA','B.Sc. IT','BLIS'],'Master degrees':['MA English','MA Hindi','MA Punjabi','MA History','MA Political Science','MA Sociology','MA Education','M.Com','MBA','MCA','M.Sc. IT','MLIS'],'Diplomas':['DBA','DCA','DLIS']};

export const PLACE_ID = 'ChIJd_LRR7PCGzkR23890yCwwmM';
export const MAPS = {
  directions: `https://www.google.com/maps/dir/?api=1&destination=Saachi+Skytrix+Solutions+Batala&destination_place_id=${PLACE_ID}`,
  reviews: `https://www.google.com/maps/search/?api=1&query=Saachi+Skytrix+Solutions+Batala&query_place_id=${PLACE_ID}`,
  embed: 'https://www.google.com/maps?q=Saachi+Skytrix+Solutions,+Aliwal+Rd,+Batala&z=17&output=embed',
};
