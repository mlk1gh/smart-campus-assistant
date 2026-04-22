const API = "http://localhost:8080/api";

const books = [
  { title: "Introduction to Algorithms (CLRS)", author: "Cormen, Leiserson, Rivest, Stein", isbn: "9780262033848", category: "Computer Science", subject: "Algorithms", description: "The definitive reference on algorithms — used in CS curricula worldwide.", location: "Central Library, Floor 2, Section CS-A", availableCopies: 4, totalCopies: 6, publishYear: "2009", resourceType: "book", accessUrl: "https://openlibrary.org/works/OL2622402W" },
  { title: "Clean Code: A Handbook of Agile Software Craftsmanship", author: "Robert C. Martin", isbn: "9780132350884", category: "Computer Science", subject: "Software Engineering", description: "Best practices for writing readable, maintainable code.", location: "Central Library, Floor 2, Section CS-B", availableCopies: 3, totalCopies: 5, publishYear: "2008", resourceType: "book" },
  { title: "Database System Concepts", author: "Silberschatz, Korth, Sudarshan", isbn: "9780078022159", category: "Computer Science", subject: "Databases", description: "Comprehensive textbook on database design, SQL, transactions, and storage.", location: "Central Library, Floor 2, Section CS-A", availableCopies: 5, totalCopies: 8, publishYear: "2019", resourceType: "book" },
  { title: "Artificial Intelligence: A Modern Approach", author: "Stuart Russell, Peter Norvig", isbn: "9780134610993", category: "Computer Science", subject: "Artificial Intelligence", description: "The standard textbook for AI courses worldwide.", location: "Central Library, Floor 2, Section CS-C", availableCopies: 2, totalCopies: 4, publishYear: "2020", resourceType: "book" },
  { title: "Deep Learning", author: "Ian Goodfellow, Yoshua Bengio, Aaron Courville", isbn: "9780262035613", category: "Computer Science", subject: "Machine Learning", description: "Foundational text on deep learning and neural networks.", location: "Central Library, Floor 2, Section CS-C", availableCopies: 3, totalCopies: 4, publishYear: "2016", resourceType: "book" },
  { title: "Computer Networks", author: "Andrew S. Tanenbaum", isbn: "9780132126953", category: "Computer Science", subject: "Networking", description: "Classic textbook covering OSI, TCP/IP, and modern networking.", location: "Central Library, Floor 2, Section CS-A", availableCopies: 4, totalCopies: 6, publishYear: "2010", resourceType: "book" },
  { title: "Operating System Concepts", author: "Silberschatz, Galvin, Gagne", isbn: "9781118063330", category: "Computer Science", subject: "Operating Systems", description: "The 'Dinosaur Book' — standard OS textbook.", location: "Central Library, Floor 2, Section CS-A", availableCopies: 5, totalCopies: 7, publishYear: "2018", resourceType: "book" },

  { title: "Engineering Mechanics: Statics", author: "R.C. Hibbeler", isbn: "9780133918922", category: "Engineering", subject: "Mechanical Engineering", description: "Foundational engineering mechanics for undergraduates.", location: "Central Library, Floor 3, Section ENG-A", availableCopies: 4, totalCopies: 6, publishYear: "2015", resourceType: "book" },
  { title: "Fundamentals of Electric Circuits", author: "Charles Alexander, Matthew Sadiku", isbn: "9780078028229", category: "Engineering", subject: "Electrical Engineering", description: "Comprehensive intro to electric circuit analysis.", location: "Central Library, Floor 3, Section ENG-B", availableCopies: 3, totalCopies: 5, publishYear: "2016", resourceType: "book" },
  { title: "Fluid Mechanics", author: "Frank M. White", isbn: "9780073398273", category: "Engineering", subject: "Mechanical Engineering", description: "Standard fluid mechanics textbook for engineering programs.", location: "Central Library, Floor 3, Section ENG-A", availableCopies: 2, totalCopies: 4, publishYear: "2015", resourceType: "book" },

  { title: "Calculus: Early Transcendentals", author: "James Stewart", isbn: "9781285741550", category: "Mathematics", subject: "Calculus", description: "The most widely used calculus textbook in universities.", location: "Central Library, Floor 1, Section MATH", availableCopies: 8, totalCopies: 12, publishYear: "2015", resourceType: "book" },
  { title: "Linear Algebra and Its Applications", author: "David C. Lay", isbn: "9780321982384", category: "Mathematics", subject: "Linear Algebra", description: "Clear introduction to vectors, matrices, and linear transformations.", location: "Central Library, Floor 1, Section MATH", availableCopies: 5, totalCopies: 8, publishYear: "2015", resourceType: "book" },
  { title: "Probability and Statistics for Engineers and Scientists", author: "Walpole, Myers, Myers, Ye", isbn: "9780321629111", category: "Mathematics", subject: "Statistics", description: "Standard probability and stats textbook for STEM majors.", location: "Central Library, Floor 1, Section MATH", availableCopies: 4, totalCopies: 6, publishYear: "2011", resourceType: "book" },

  { title: "Principles of Marketing", author: "Philip Kotler, Gary Armstrong", isbn: "9780134492513", category: "Business", subject: "Marketing", description: "The world's most popular marketing textbook.", location: "Central Library, Floor 4, Section BUS-A", availableCopies: 4, totalCopies: 7, publishYear: "2017", resourceType: "book" },
  { title: "Financial Accounting", author: "Walter T. Harrison, Charles T. Horngren", isbn: "9780134127620", category: "Business", subject: "Accounting", description: "Comprehensive intro to financial accounting principles.", location: "Central Library, Floor 4, Section BUS-B", availableCopies: 5, totalCopies: 8, publishYear: "2017", resourceType: "book" },
  { title: "Organizational Behavior", author: "Stephen P. Robbins, Timothy A. Judge", isbn: "9780134729329", category: "Business", subject: "Management", description: "Leading textbook on organizational behavior and management.", location: "Central Library, Floor 4, Section BUS-A", availableCopies: 3, totalCopies: 5, publishYear: "2018", resourceType: "book" },

  { title: "Gray's Anatomy for Students", author: "Richard Drake, A. Wayne Vogl, Adam Mitchell", isbn: "9780323393041", category: "Medicine", subject: "Anatomy", description: "Modern anatomy textbook for medical students.", location: "Medical Library, Floor 1, Section MED-A", availableCopies: 4, totalCopies: 6, publishYear: "2019", resourceType: "book" },
  { title: "Robbins Basic Pathology", author: "Vinay Kumar, Abul Abbas, Jon Aster", isbn: "9780323353175", category: "Medicine", subject: "Pathology", description: "Standard pathology textbook for medical curricula.", location: "Medical Library, Floor 1, Section MED-B", availableCopies: 3, totalCopies: 5, publishYear: "2017", resourceType: "book" },
  { title: "Harrison's Principles of Internal Medicine", author: "Jameson, Fauci, Kasper, Hauser, Longo, Loscalzo", isbn: "9781259644030", category: "Medicine", subject: "Internal Medicine", description: "The most respected internal medicine reference.", location: "Medical Library, Floor 2, Section MED-C", availableCopies: 2, totalCopies: 3, publishYear: "2018", resourceType: "book" },

  { title: "Organic Chemistry", author: "Paula Yurkanis Bruice", isbn: "9780134042282", category: "Science", subject: "Chemistry", description: "Comprehensive organic chemistry textbook.", location: "Central Library, Floor 1, Section SCI-A", availableCopies: 3, totalCopies: 5, publishYear: "2016", resourceType: "book" },
  { title: "Campbell Biology", author: "Lisa Urry, Michael Cain, Steven Wasserman", isbn: "9780134093413", category: "Science", subject: "Biology", description: "The most widely used college biology textbook.", location: "Central Library, Floor 1, Section SCI-B", availableCopies: 4, totalCopies: 6, publishYear: "2016", resourceType: "book" },
  { title: "University Physics with Modern Physics", author: "Hugh D. Young, Roger A. Freedman", isbn: "9780133969290", category: "Science", subject: "Physics", description: "Standard calculus-based physics textbook.", location: "Central Library, Floor 1, Section SCI-C", availableCopies: 5, totalCopies: 8, publishYear: "2015", resourceType: "book" },

  { title: "النحو الواضح في قواعد اللغة العربية", author: "علي الجارم ومصطفى أمين", isbn: "9789777190039", category: "Arabic", subject: "اللغة العربية", description: "مرجع كلاسيكي في تعليم النحو العربي.", location: "Central Library, Floor 5, Section AR", availableCopies: 6, totalCopies: 10, publishYear: "2010", resourceType: "book" },
  { title: "تاريخ الأدب العربي", author: "شوقي ضيف", isbn: "9789770208984", category: "Arabic", subject: "الأدب العربي", description: "موسوعة شاملة لتاريخ الأدب العربي عبر العصور.", location: "Central Library, Floor 5, Section AR", availableCopies: 4, totalCopies: 6, publishYear: "2008", resourceType: "book" },
  { title: "تفسير القرآن العظيم", author: "ابن كثير", isbn: "9789953440002", category: "Islamic Studies", subject: "التفسير", description: "تفسير ابن كثير — من أشهر كتب التفسير.", location: "Central Library, Floor 5, Section ISL", availableCopies: 5, totalCopies: 8, publishYear: "2000", resourceType: "book" },
  { title: "صحيح البخاري", author: "محمد بن إسماعيل البخاري", isbn: "9789953520827", category: "Islamic Studies", subject: "الحديث", description: "أصح كتب الحديث النبوي.", location: "Central Library, Floor 5, Section ISL", availableCopies: 7, totalCopies: 10, publishYear: "2002", resourceType: "book" },

  { title: "IEEE Xplore Digital Library", author: "IEEE", category: "Digital Resource", subject: "Engineering & CS Journals", description: "Online access to millions of IEEE journal articles, conference papers, and standards.", location: "Online — KFU Network Access", resourceType: "journal", accessUrl: "https://ieeexplore.ieee.org" },
  { title: "ScienceDirect", author: "Elsevier", category: "Digital Resource", subject: "Multidisciplinary Journals", description: "Full-text access to thousands of Elsevier journals across science, technology, and medicine.", location: "Online — KFU Network Access", resourceType: "journal", accessUrl: "https://www.sciencedirect.com" },
  { title: "Saudi Digital Library (SDL)", author: "وزارة التعليم", category: "Digital Resource", subject: "Multidisciplinary", description: "المكتبة الرقمية السعودية — أكبر تجمع للمصادر الأكاديمية الإلكترونية في المنطقة العربية.", location: "Online — KFU Network Access", resourceType: "database", accessUrl: "https://sdl.edu.sa" },
];

let ok = 0, fail = 0;
for (const b of books) {
  try {
    const r = await fetch(`${API}/library`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(b),
    });
    if (r.ok) ok++;
    else { fail++; console.error("FAIL", b.title, await r.text()); }
  } catch (e) {
    fail++; console.error("ERR", b.title, e.message);
  }
}
console.log(`✓ Inserted ${ok} library resources, ${fail} failed`);
