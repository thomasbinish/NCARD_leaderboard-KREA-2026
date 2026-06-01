/**
 * data.js — Student Data & Data Abstraction Layer
 * NorthCARD MBA 2025–27 · Data Science Assessment Leaderboard
 *
 * ─────────────────────────────────────────────────────────────
 *  HOW TO UPDATE DATA IN THE FUTURE
 * ─────────────────────────────────────────────────────────────
 *  Option A — Edit this file directly:
 *    Update the RAW array below. Each entry: { name, roll, fds, ml, group }
 *    fds / ml accept null for missing scores, 0 for absent.
 *
 *  Option B — Load from JSON file:
 *    Call DataLoader.fromJSON('/path/to/students.json') and await it.
 *    JSON format: [{"name":"...","roll":"...","fds":47,"ml":45,"group":"A"}, ...]
 *
 *  Option C — Load from CSV file:
 *    Call DataLoader.fromCSV('/path/to/students.csv') and await it.
 *    CSV format: name,roll,fds,ml,group  (header row required)
 *
 *  Option D — Load from Google Sheets (published as CSV):
 *    Publish sheet to web (File → Share → Publish to web → CSV)
 *    Call DataLoader.fromGoogleSheet('YOUR_SHEET_ID') and await it.
 *
 *  Option E — Load from REST API:
 *    Call DataLoader.fromAPI('https://your-api.com/students') and await it.
 *    API must return JSON array in the same format as Option B.
 * ─────────────────────────────────────────────────────────────
 */

// ── RAW STUDENT DATA ─────────────────────────────────────────
// Edit only this section when student data changes.
const RAW = [
  {name:"Abhinav Sinha",roll:"MBA202527-006",fds:47,ml:45,group:"A"},
  {name:"Abhishek Patel",roll:"MBA202527-128",fds:31,ml:45,group:"F"},
  {name:"Adwaith R K Nair",roll:"MBA202527-113",fds:45,ml:38,group:"K"},
  {name:"Akanksha Singh",roll:"MBA202527-004",fds:40,ml:42,group:"D"},
  {name:"Anant Batwal",roll:"MBA202527-066",fds:35,ml:44,group:"H"},
  {name:"Aniket Singh",roll:"MBA202527-068",fds:35,ml:42,group:"C"},
  {name:"Aniket Vijay Patil",roll:"MBA202527-101",fds:20,ml:44,group:"I"},
  {name:"Anisha Joon",roll:"MBA202527-240",fds:28,ml:35,group:"B"},
  {name:"Arjun Kumar Sindhu",roll:"MBA202527-056",fds:10,ml:42,group:"G"},
  {name:"Aryan Bhansali",roll:"MBA202527-250",fds:32,ml:41,group:"J"},
  {name:"Atul Kumar Jaiswal",roll:"MBA202527-189",fds:37,ml:45,group:"E"},
  {name:"Ayush Gulia",roll:"MBA202527-109",fds:40,ml:40,group:"B"},
  {name:"Ayush Sah",roll:"MBA202527-097",fds:23,ml:38,group:"G"},
  {name:"Ayush Sharma",roll:"MBA202527-163",fds:37,ml:44,group:"A"},
  {name:"Bajrang Kumar Sahu",roll:"MBA202527-015",fds:39,ml:30,group:"E"},
  {name:"Bhaskar Arya",roll:"MBA202527-106",fds:32,ml:42,group:"I"},
  {name:"Bikash Kumar Senapati",roll:"MBA202527-021",fds:30,ml:37,group:"D"},
  {name:"Chinni Sumanth",roll:"MBA202527-289",fds:38,ml:23,group:"H"},
  {name:"Dantuluri Saketh Varma",roll:"MBA202527-212",fds:38,ml:32,group:"C"},
  {name:"Deepak Choudhary",roll:"MBA202527-254",fds:37,ml:45,group:"J"},
  {name:"Divya Sachan",roll:"MBA202527-147",fds:30,ml:40,group:"F"},
  {name:"G Yaswanth",roll:"MBA202527-019",fds:45,ml:30,group:"K"},
  {name:"Gowtham Babu Marripudi",roll:"MBA202527-298",fds:18,ml:30,group:"C"},
  {name:"Gurram Pavan",roll:"MBA202527-299",fds:32,ml:25,group:"J"},
  {name:"Harikishan Sangati",roll:"MBA202527-274",fds:35,ml:40,group:"E"},
  {name:"Harish Sagala",roll:"MBA202527-280",fds:37,ml:30,group:"H"},
  {name:"Harshit Tailor",roll:"MBA202527-018",fds:42,ml:43,group:"B"},
  {name:"Ishaan Singh",roll:"MBA202527-169",fds:35,ml:44,group:"G"},
  {name:"K Jagajeet",roll:"MBA202527-218",fds:46,ml:30,group:"A"},
  {name:"Kamal Dhaker",roll:"MBA202527-257",fds:32,ml:40,group:"I"},
  {name:"Khushi A C",roll:"MBA202527-089",fds:33,ml:20,group:"D"},
  {name:"Khushi Sehgal",roll:"MBA202527-148",fds:33,ml:40,group:"F"},
  {name:"Kingshuk Banerjee",roll:"MBA202527-088",fds:45,ml:44,group:"K"},
  {name:"Krishanu Singh",roll:"MBA220527-063",fds:42,ml:44,group:"E"},
  {name:"Lakshmi Priya",roll:"MBA202527-179",fds:45,ml:42,group:"H"},
  {name:"Laxmi Rai",roll:"MBA202527-115",fds:40,ml:32,group:"B"},
  {name:"M Venkat Praneeth",roll:"MBA202527-290",fds:32,ml:43,group:"G"},
  {name:"Mandalapu Pavan",roll:"MBA202527-287",fds:38,ml:43,group:"A"},
  {name:"Masum Hassan Khan",roll:"MBA202527-205",fds:15,ml:41,group:"I"},
  {name:"Mohammed Saqlein Mulla",roll:"MBA202527-145",fds:37,ml:43,group:"D"},
  {name:"Mohnish Vasudev Acharya",roll:"MBA202527-041",fds:30,ml:44,group:"F"},
  {name:"Mukul Sharma",roll:"MBA202527-023",fds:35,ml:31,group:"K"},
  {name:"Niby Saji",roll:"MBA202527-197",fds:40,ml:40,group:"A"},
  {name:"Nihal Singh",roll:"MBA202527-073",fds:37,ml:45,group:"I"},
  {name:"Niharika Sharma",roll:"MBA202527-070",fds:44,ml:38,group:"D"},
  {name:"Nikunj Ramesh Choudhary",roll:"MBA202527-178",fds:28,ml:42,group:"F"},
  {name:"Nitin Kumar",roll:"MBA202527-242",fds:30,ml:46,group:"K"},
  {name:"Panchireddy Mahesh",roll:"MBA202527-294",fds:33,ml:35,group:"B"},
  {name:"Parvesh Mustakim",roll:"MBA202527-122",fds:47,ml:20,group:"G"},
  {name:"Prakashini Gupta",roll:"MBA202527-103",fds:41,ml:40,group:"E"},
  {name:"Pratham Sharma",roll:"MBA202527-253",fds:37,ml:41,group:"H"},
  {name:"Praveen Sharma",roll:"MBA202527-028",fds:37,ml:45,group:"C"},
  {name:"Prince Khatti",roll:"MBA202527-154",fds:37,ml:44,group:"J"},
  {name:"Priyanka Garg",roll:"MBA202527-234",fds:42,ml:38,group:"A"},
  {name:"Pulkit Dube",roll:"MBA202527-069",fds:20,ml:40,group:"I"},
  {name:"Purvi Lodha",roll:"MBA202527-099",fds:44,ml:45,group:"D"},
  {name:"Raghav Arora",roll:"MBA202527-261",fds:39,ml:38,group:"F"},
  {name:"Raj Guruprasad Chaware",roll:"MBA202527-227",fds:35,ml:43,group:"K"},
  {name:"Rajat Shalikram Nagapure",roll:"MBA202527-213",fds:28,ml:38,group:"B"},
  {name:"Muvvala Venkata Soma Arun Yadav",roll:"MBA202527-284",fds:35,ml:41,group:"G"},
  {name:"Riddhi Gamoth",roll:"MBA202527-175",fds:42,ml:43,group:"E"},
  {name:"Sadhu Venkateswarlu",roll:"MBA202527-286",fds:38,ml:30,group:"H"},
  {name:"Sagnik Das",roll:"MBA202527-225",fds:37,ml:44,group:"C"},
  {name:"Sai Charan Vaqnkarakunta",roll:"MBA202527-288",fds:32,ml:38,group:"J"},
  {name:"Saikam Goutham Anand",roll:"MBA202527-301",fds:32,ml:37,group:"J"},
  {name:"Sanjeev Kumar Guttula",roll:"MBA202527-276",fds:32,ml:30,group:"I"},
  {name:"Sayak Sadhukhan",roll:"MBA202527-052",fds:37,ml:41,group:"D"},
  {name:"Shashwat Singh",roll:"MBA202527-245",fds:33,ml:41,group:"F"},
  {name:"Shivam Kumar Tiwari",roll:"MBA202527-054",fds:40,ml:37,group:"K"},
  {name:"Shivank Sharma",roll:"MBA202527-001",fds:30,ml:42,group:"B"},
  {name:"Sneha Shah",roll:"MBA202527-084",fds:35,ml:42,group:"G"},
  {name:"Soubhagya Biswas",roll:"MBA202527-134",fds:42,ml:38,group:"E"},
  {name:"Supriya Sahu",roll:"MBA202527-157",fds:35,ml:43,group:"H"},
  {name:"Tanishka Singh",roll:"MBA202527-090",fds:15,ml:40,group:"C"},
  {name:"Tannu Devi",roll:"MBA202527-241",fds:42,ml:40,group:"J"},
  {name:"Thupakula Sai Gokul Reddy",roll:"MBA202527-291",fds:37,ml:32,group:"A"},
  {name:"Tirthankar Baruah",roll:"MBA202527-062",fds:33,ml:41,group:"I"},
  {name:"Vaibhav Acharya",roll:"MBA202527-156",fds:41,ml:40,group:"D"},
  {name:"Vakkalagadda Namita",roll:"MBA202527-295",fds:33,ml:30,group:"F"},
  {name:"Vibhay Singh",roll:"MBA202527-251",fds:35,ml:32,group:"K"},
  {name:"Vidhi Bundela",roll:"MBA202527-160",fds:40,ml:44,group:"B"},
  {name:"Vijay Pratap Singh Bhadoria",roll:"MBA202527-003",fds:35,ml:45,group:"G"},
  {name:"Vikas Upadhyay",roll:"MBA202527-264",fds:32,ml:38,group:"E"},
  {name:"Yash Agarwal",roll:"MBA202527-098",fds:38,ml:35,group:"H"},
  {name:"Yashendra Singh Kushwaha",roll:"MBA202527-182",fds:32,ml:38,group:"C"},
  {name:"Yuvraj Singh Shekhawat",roll:"MBA202527-244",fds:37,ml:46,group:"J"},
  {name:"Shambhavi M A",roll:"MBA202527-248",fds:44,ml:40,group:"A"},
  {name:"Divyansh Tiwari",roll:"MBA202527-020",fds:33,ml:43,group:"F"},
  {name:"Sumukh S",roll:"MBA202527-237",fds:38,ml:35,group:"H"},
];

// ── DATA ABSTRACTION LAYER ────────────────────────────────────
// Swap out the loader without changing any app logic.

const DataLoader = {
  /**
   * Load from the built-in RAW array (default / offline mode).
   */
  fromRaw() {
    return Promise.resolve([...RAW]);
  },

  /**
   * Load from a JSON file URL.
   * Format: [{ name, roll, fds, ml, group }, ...]
   */
  async fromJSON(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`JSON fetch failed: ${res.status}`);
    return res.json();
  },

  /**
   * Load from a CSV file URL.
   * Required header: name,roll,fds,ml,group
   */
  async fromCSV(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`CSV fetch failed: ${res.status}`);
    const text = await res.text();
    const lines = text.trim().split('\n');
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    return lines.slice(1).map(line => {
      const vals = line.split(',').map(v => v.trim());
      const obj = {};
      headers.forEach((h, i) => { obj[h] = vals[i]; });
      return {
        name: obj.name || '',
        roll: obj.roll || '',
        fds: obj.fds !== '' && obj.fds != null ? +obj.fds : null,
        ml: obj.ml !== '' && obj.ml != null ? +obj.ml : null,
        group: obj.group || ''
      };
    });
  },

  /**
   * Load from a Google Sheet published as CSV.
   * 1. Open your Google Sheet
   * 2. File → Share → Publish to web → Choose "Comma-separated values (.csv)"
   * 3. Copy the URL and pass it as the argument
   */
  async fromGoogleSheet(publishedCsvUrl) {
    return this.fromCSV(publishedCsvUrl);
  },

  /**
   * Load from a REST API endpoint.
   * API must return: [{ name, roll, fds, ml, group }, ...]
   */
  async fromAPI(apiUrl, options = {}) {
    const res = await fetch(apiUrl, options);
    if (!res.ok) throw new Error(`API fetch failed: ${res.status}`);
    return res.json();
  }
};

// ── CONFIGURE SOURCE HERE ─────────────────────────────────────
// Change this function to switch data sources.
// Must return a Promise that resolves to an array of student objects.
function getStudentData() {
  // Default: use built-in data (works offline, no server needed)
  return DataLoader.fromRaw();

  // Uncomment one of these to use an external source instead:
  // return DataLoader.fromJSON('./students.json');
  // return DataLoader.fromCSV('./students.csv');
  // return DataLoader.fromGoogleSheet('https://docs.google.com/spreadsheets/d/.../pub?output=csv');
  // return DataLoader.fromAPI('https://your-api.com/students');
}
