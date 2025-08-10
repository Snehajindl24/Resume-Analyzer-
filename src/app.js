import React, { useState, useCallback, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, RadialBarChart, RadialBar, Legend, Tooltip } from 'recharts';

// Custom Modal component for error messages
const ErrorModal = ({ message, onClose }) => {
  if (!message) return null;

  return (
    <div className="fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 max-w-sm w-full text-center transform transition-all duration-300 scale-100">
        <h3 className="text-2xl font-bold text-red-500 mb-4">Error</h3>
        <p className="text-gray-700 dark:text-gray-300 mb-6">{message}</p>
        <button
          onClick={onClose}
          className="px-6 py-2 bg-red-500 text-white font-semibold rounded-full hover:bg-red-600 transition-colors"
        >
          Close
        </button>
      </div>
    </div>
  );
};


const App = () => {
  // State for the resume content, job description, and various outputs
  const [resumeText, setResumeText] = useState(
    `John Doe
123 Main Street, Anytown, USA
john.doe@email.com | (123) 456-7890
LinkedIn: linkedin.com/in/johndoe

Summary
A highly motivated and results-oriented software engineer with 5 years of experience in developing and deploying scalable web applications. Proficient in JavaScript, React, Node.js, and Python. Seeking to leverage technical skills and problem-solving abilities to contribute to a dynamic team.

Experience
Senior Software Engineer | Tech Solutions Inc. | 2021 - Present
- Led a team of 4 engineers in the development of a new e-commerce platform using React and Node.js.
- Implemented a microservices architecture, reducing latency by 30%.
- Mentored junior developers and conducted code reviews.

Software Engineer | Innovate Corp. | 2018 - 2021
- Developed and maintained front-end features for a B2B SaaS product using React and Redux.
- Collaborated with product managers and designers to deliver high-quality user experiences.

Skills
- Programming Languages: JavaScript, Python, Java, C++
- Frameworks/Libraries: React, Node.js, Express, Django, Redux, Tailwind CSS
- Databases: PostgreSQL, MongoDB
- Tools: Git, Docker, AWS, Jira
- Methodologies: Agile, Scrum
`
  );
  const [jobDescription, setJobDescription] = useState(
    `Job Title: Senior React Developer
Company: Web Innovations
Location: San Francisco, CA

Job Description
We are looking for a Senior React Developer to join our team. The ideal candidate will have extensive experience with the React ecosystem, including Redux and Next.js. You should be proficient in JavaScript and modern front-end technologies. Experience with Node.js and RESTful APIs is a plus.

Responsibilities:
- Design, develop, and maintain high-performance web applications using React.
- Collaborate with the design and product teams to create a seamless user experience.
- Write clean, maintainable, and testable code.
- Participate in code reviews to ensure code quality.

Requirements:
- 5+ years of experience in front-end development.
- Strong proficiency in JavaScript (ES6+), HTML, and CSS.
- In-depth knowledge of React.js and its core principles.
- Experience with popular React workflows (e.g., Redux, Context API).
- Experience with RESTful APIs.
- Familiarity with version control systems, suchs as Git.
`
  );
  // The analysis result is now an object to support the "Apply Suggestions" feature
  const [analysisResult, setAnalysisResult] = useState(null);
  const [coverLetter, setCoverLetter] = useState('');
  const [interviewQuestions, setInterviewQuestions] = useState([]);
  const [resumeSummary, setResumeSummary] = useState('');
  const [summaryWordCount, setSummaryWordCount] = useState(20);
  const maxQuestions = 20;

  // State for loading indicators and errors for each feature
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [loadingCoverLetter, setLoadingCoverLetter] = useState(false);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [error, setError] = useState(null);

  // State for dark mode
  const [isDarkMode, setIsDarkMode] = useState(true);

  // State for file upload drag-and-drop
  const [isDragging, setIsDragging] = useState(false);

  // Use a useEffect to apply the 'dark' class to the html element
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // A helper function to fetch unstructured text from the Gemini API
  const fetchUnstructuredGeminiText = useCallback(async (prompt) => {
    const chatHistory = [{ role: "user", parts: [{ text: prompt }] }];
    const payload = { contents: chatHistory };
    const apiKey = "";
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }

    const result = await response.json();
    if (result.candidates && result.candidates.length > 0 &&
        result.candidates[0].content && result.candidates[0].content.parts &&
        result.candidates[0].content.parts.length > 0) {
      return result.candidates[0].content.parts[0].text;
    }

    throw new Error('Unexpected API response structure.');
  }, []);

  // A helper function to fetch structured JSON from the Gemini API
  const fetchStructuredGeminiText = useCallback(async (prompt, schema) => {
    const chatHistory = [{ role: "user", parts: [{ text: prompt }] }];
    const payload = {
        contents: chatHistory,
        generationConfig: {
            responseMimeType: "application/json",
            responseSchema: schema
        }
    };
    const apiKey = "";
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }

    const result = await response.json();
    if (result.candidates && result.candidates.length > 0 &&
        result.candidates[0].content && result.candidates[0].content.parts &&
        result.candidates[0].content.parts.length > 0) {
      let jsonText = result.candidates[0].content.parts[0].text;
      
      // Robustly handle cases where the model wraps the JSON in a markdown code block
      if (jsonText.startsWith('```json')) {
        const match = jsonText.match(/```json\n([\s\S]*)\n```/);
        if (match && match[1]) {
          jsonText = match[1];
        }
      }
      
      return JSON.parse(jsonText);
    }

    throw new Error('Unexpected API response structure.');
  }, []);

  // Function to handle the resume analysis process
  const handleAnalyze = useCallback(async () => {
    // Reset all other results
    setCoverLetter('');
    setInterviewQuestions([]);
    setResumeSummary('');
    setLoadingAnalysis(true);
    setError(null);

    const prompt = `
      You are an expert resume analyst specializing in ATS (Applicant Tracking System) compatibility. Your task is to compare a resume with a job description and provide a detailed analysis focused on both keyword matching and formatting best practices for an ATS.

      Please provide feedback on the following points:
      1. **ATS Compatibility:** Analyze the resume's structure and headings. Suggest changes to use standard section headings (e.g., "Professional Experience", "Education") instead of creative or non-standard ones. Note that you are working with plain text, so you cannot check for things like font usage or multi-column layouts, but you can infer structural issues from the text itself.
      2. **Keyword Matching:** Identify skills and keywords from the job description that are present in the resume.
      3. **Missing Skills:** List important skills from the job description that are missing from the resume.

      Return the analysis in a JSON object with a numeric atsCompatibilityScore (0-100), a numeric chancesForSelectionScore (0-100), and arrays for matchedSkills, missingSkills, strongPoints, and suggestions.

      Here is the resume:
      ---
      ${resumeText}
      ---

      Here is the job description:
      ---
      ${jobDescription}
      ---
    `;

    const analysisSchema = {
      type: "OBJECT",
      properties: {
        "atsCompatibilityScore": { "type": "NUMBER" },
        "chancesForSelectionScore": { "type": "NUMBER" }, // Changed to a numeric score
        "matchedSkills": { "type": "ARRAY", "items": { "type": "STRING" } },
        "missingSkills": { "type": "ARRAY", "items": { "type": "STRING" } },
        "strongPoints": { "type": "ARRAY", "items": { "type": "STRING" } },
        "suggestions": { "type": "ARRAY", "items": { "type": "STRING" } },
        "resumeSummaryUpdate": { "type": "STRING" }
      }
    };

    try {
      const parsedResult = await fetchStructuredGeminiText(prompt, analysisSchema);
      setAnalysisResult(parsedResult);
    } catch (err) {
      console.error("Error during API call:", err);
      setError("An error occurred. Please try again. Ensure the API is returning valid JSON.");
    } finally {
      setLoadingAnalysis(false);
    }
  }, [resumeText, jobDescription, fetchStructuredGeminiText]);

  // Function to handle cover letter generation
  const handleGenerateCoverLetter = useCallback(async () => {
    // Reset all other results
    setAnalysisResult(null);
    setInterviewQuestions([]);
    setResumeSummary('');
    setLoadingCoverLetter(true);
    setError(null);

    const prompt = `
      Draft a professional cover letter for the resume and job description provided.
      The cover letter should be tailored to the job, highlighting relevant experience and skills from the resume that match the job description.
      Use a formal and polite tone. Do not include placeholder text like "[Your Name]".
      Please use clear paragraphs and headings.

      Here is the resume:
      ---
      ${resumeText}
      ---

      Here is the job description:
      ---
      ${jobDescription}
      ---
    `;
    
    try {
      const text = await fetchUnstructuredGeminiText(prompt);
      setCoverLetter(text);
    } catch (err) {
      console.error("Error during API call:", err);
      setError("An error occurred. Please try again.");
    } finally {
      setLoadingCoverLetter(false);
    }
  }, [resumeText, jobDescription, fetchUnstructuredGeminiText]);

  // Function to handle initial interview question generation
  const handleGenerateInterviewQuestions = useCallback(async () => {
    // Reset all other results
    setAnalysisResult(null);
    setCoverLetter('');
    setResumeSummary('');
    setLoadingQuestions(true);
    setError(null);

    const prompt = `
      Based on the provided job description and resume, generate a list of 5 potential interview questions a hiring manager might ask.
      Include a mix of technical questions and behavioral questions.
      Format the response as a numbered list without any special symbols or markdown.

      Here is the resume:
      ---
      ${resumeText}
      ---

      Here is the job description:
      ---
      ${jobDescription}
      ---
    `;

    try {
      const text = await fetchUnstructuredGeminiText(prompt);
      const questionsArray = text.split('\n').filter(line => line.trim() !== '').map(q => q.replace(/^\d+\.\s*/, ''));
      setInterviewQuestions(questionsArray);
    } catch (err) {
      console.error("Error during API call:", err);
      setError("An error occurred. Please try again.");
    } finally {
      setLoadingQuestions(false);
    }
  }, [resumeText, jobDescription, fetchUnstructuredGeminiText]);

  // Function to add more interview questions
  const handleMoreQuestions = useCallback(async () => {
    if (interviewQuestions.length >= maxQuestions) return;
    setLoadingQuestions(true);
    setError(null);

    const questionsToGenerate = Math.min(5, maxQuestions - interviewQuestions.length);
    const prompt = `
      Based on the provided job description and resume, generate ${questionsToGenerate} more potential interview questions.
      Include a mix of technical and behavioral questions.
      Format the response as a numbered list without any special symbols or markdown.

      Here is the resume:
      ---
      ${resumeText}
      ---

      Here is the job description:
      ---
      ${jobDescription}
      ---
    `;
    
    try {
      const text = await fetchUnstructuredGeminiText(prompt);
      const newQuestionsArray = text.split('\n').filter(line => line.trim() !== '').map(q => q.replace(/^\d+\.\s*/, ''));
      setInterviewQuestions(prevQuestions => [...prevQuestions, ...newQuestionsArray]);
    } catch (err) {
      console.error("Error during API call:", err);
      setError("An error occurred. Please try again.");
    } finally {
      setLoadingQuestions(false);
    }
  }, [resumeText, jobDescription, interviewQuestions, fetchUnstructuredGeminiText]);

  // Function to handle resume summary improvement
  const handleImproveResumeSummary = useCallback(async () => {
    // Reset all other results
    setAnalysisResult(null);
    setCoverLetter('');
    setInterviewQuestions([]);
    setLoadingSummary(true);
    setError(null);

    const currentSummary = resumeText.match(/Summary\n(.+?)\n\n/s)?.[1]?.trim() || '';
    const prompt = `
      Rewrite the following resume summary to be more impactful and better aligned with a Senior React Developer role.
      Focus on quantifiable achievements where possible and use strong action verbs.
      The output should be a single paragraph of text around ${summaryWordCount} words, without any markdown or special symbols.
      Here is the current resume summary: "${currentSummary}"
      Here is the job description: "${jobDescription}"
    `;

    try {
      const text = await fetchUnstructuredGeminiText(prompt);
      setResumeSummary(text);
    } catch (err) {
      console.error("Error during API call:", err);
      setError("An error occurred. Please try again.");
    } finally {
      setLoadingSummary(false);
    }
  }, [resumeText, jobDescription, summaryWordCount, fetchUnstructuredGeminiText]);

  // New function to handle file drops for resume text
  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) {
      // Check file type and provide appropriate feedback
      if (file.type === 'text/plain') {
        const reader = new FileReader();
        reader.onload = (event) => {
          setResumeText(event.target.result);
          setError(null);
        };
        reader.readAsText(file);
      } else if (file.type === 'application/pdf' || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        setError("For now, only .txt files can be automatically parsed. Please copy and paste the content from your .pdf or .docx file.");
      } else {
        setError("Unsupported file type. Please use a .txt file.");
      }
    }
  };

  // New function to apply suggestions to the resume text while keeping its format
  const handleApplySuggestions = useCallback(() => {
    if (!analysisResult || !analysisResult.suggestions || analysisResult.suggestions.length === 0) {
      return;
    }
    
    // Create a new section for suggestions at the top of the resume content
    const suggestionsText = analysisResult.suggestions.map(s => `- ${s}`).join('\n');
    const newResumeText = `## AI-Generated Suggestions\n\n${suggestionsText}\n\n---\n\n${resumeText}`;
    setResumeText(newResumeText);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [analysisResult, resumeText]);

  // A helper function to render results from the JSON object
  const renderAnalysis = (result) => {
    const renderSkills = (skills, type) => (
      <div className="flex flex-wrap gap-2">
        {skills.map((skill, index) => (
          <span
            key={index}
            className={`px-3 py-1 rounded-full text-sm font-semibold
              ${type === 'matched' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'}`}
          >
            {skill}
          </span>
        ))}
      </div>
    );
    
    // Data for the radial chart
    const atsScore = result.atsCompatibilityScore;
    const endAngleAts = 90 - (atsScore / 100) * 360;
    const atsData = [{
      name: 'ATS Score',
      value: atsScore,
      fill: isDarkMode ? '#8dd1e1' : '#0088fe' // Color for the bar
    }];
    
    // Data for the new Chances of Selection radial chart
    const chancesScore = result.chancesForSelectionScore;
    const endAngleChances = 90 - (chancesScore / 100) * 360;
    const chancesData = [{
      name: 'Chances Score',
      value: chancesScore,
      fill: isDarkMode ? '#ffc658' : '#ffbb28' // Different color for the new chart
    }];
    
    // Data for the pie chart
    const skillData = [
      { name: 'Matched Skills', value: result.matchedSkills.length },
      { name: 'Missing Skills', value: result.missingSkills.length },
    ];

    const COLORS = [isDarkMode ? '#82ca9d' : '#00c49f', isDarkMode ? '#ffc658' : '#ffbb28']; // Colors for pie chart

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-8">
        {/* ATS Compatibility Score Chart */}
        {result.atsCompatibilityScore && (
          <div className="bg-gray-800 dark:bg-white rounded-2xl shadow-xl p-6 flex flex-col items-center justify-center">
            <h3 className="text-2xl font-bold mb-4 text-center text-blue-400 dark:text-blue-600">
              <span className="font-extrabold">ATS Compatibility Score</span>
            </h3>
            <ResponsiveContainer width="100%" height={200}>
              <RadialBarChart innerRadius="70%" outerRadius="90%" data={atsData} startAngle={90} endAngle={endAngleAts}>
                <RadialBar minAngle={15} background clockWise dataKey="value" />
                <Tooltip cursor={{ fill: 'transparent' }} />
                <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" className="text-3xl font-bold text-white dark:text-gray-900">
                  {`${atsData[0].value}%`}
                </text>
              </RadialBarChart>
            </ResponsiveContainer>
          </div>
        )}
        
        {/* Chances of Selection Score Chart */}
        {result.chancesForSelectionScore && (
          <div className="bg-gray-800 dark:bg-white rounded-2xl shadow-xl p-6 flex flex-col items-center justify-center">
            <h3 className="text-2xl font-bold mb-4 text-center text-yellow-400 dark:text-yellow-600">
              <span className="font-extrabold">Chances of Selection Score</span>
            </h3>
            <ResponsiveContainer width="100%" height={200}>
              <RadialBarChart innerRadius="70%" outerRadius="90%" data={chancesData} startAngle={90} endAngle={endAngleChances}>
                <RadialBar minAngle={15} background clockWise dataKey="value" />
                <Tooltip cursor={{ fill: 'transparent' }} />
                <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" className="text-3xl font-bold text-white dark:text-gray-900">
                  {`${chancesData[0].value}%`}
                </text>
              </RadialBarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Skill Breakdown Pie Chart */}
        {(result.matchedSkills?.length > 0 || result.missingSkills?.length > 0) && (
          <div className="bg-gray-800 dark:bg-white rounded-2xl shadow-xl p-6 flex flex-col items-center justify-center">
            <h3 className="text-2xl font-bold mb-4 text-center text-purple-400 dark:text-purple-600">
              <span className="font-extrabold">Skill Breakdown</span>
            </h3>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={skillData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  fill="#8884d8"
                  paddingAngle={5}
                  dataKey="value"
                >
                  {skillData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        {result.strongPoints?.length > 0 && (
          <div className="bg-gray-800 dark:bg-white rounded-2xl shadow-xl p-6 md:col-span-3">
            <h3 className="text-2xl font-bold mb-4 text-green-400 dark:text-green-600">
              <span className="font-extrabold">Your Strong Points</span>
            </h3>
            {result.strongPoints.map((item, index) => (
              <p key={index} className="text-lg my-2 text-green-300 dark:text-green-700 font-semibold">{item}</p>
            ))}
          </div>
        )}

        {result.matchedSkills?.length > 0 && (
          <div className="bg-gray-800 dark:bg-white rounded-2xl shadow-xl p-6 md:col-span-3">
            <h3 className="text-2xl font-bold mb-4 text-green-400 dark:text-green-600">
              <span className="font-extrabold">Matched Skills</span>
            </h3>
            {renderSkills(result.matchedSkills, 'matched')}
          </div>
        )}
        
        {result.missingSkills?.length > 0 && (
          <div className="bg-gray-800 dark:bg-white rounded-2xl shadow-xl p-6 md:col-span-3">
            <h3 className="text-2xl font-bold mb-4 text-red-400 dark:text-red-600">
              <span className="font-extrabold">Missing Skills</span>
            </h3>
            {renderSkills(result.missingSkills, 'missing')}
          </div>
        )}

        {result.suggestions?.length > 0 && (
          <div className="bg-gray-800 dark:bg-white rounded-2xl shadow-xl p-6 md:col-span-3">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-2xl font-bold text-yellow-400 dark:text-yellow-600">
                <span className="font-extrabold">Suggestions for Improvement</span>
              </h3>
              <button
                onClick={handleApplySuggestions}
                className="px-4 py-2 text-lg font-semibold rounded-full transition-all duration-300 transform hover:-translate-y-1 bg-yellow-600 hover:bg-yellow-700 text-white shadow-lg"
              >
                Apply Suggestions
              </button>
            </div>
            {result.suggestions.map((item, index) => (
              <p key={index} className="text-lg my-2 text-gray-300 dark:text-gray-700">{item}</p>
            ))}
          </div>
        )}
      </div>
    );
  };
  
  // Renders the cover letter content
  const renderCoverLetter = (text) => (
    <div className="bg-gray-800 dark:bg-white rounded-2xl shadow-xl p-6 mb-8">
      <h3 className="text-2xl font-bold mb-4 text-purple-400 dark:text-purple-600">
        <span className="font-extrabold">Generated Cover Letter</span>
      </h3>
      <div className="whitespace-pre-line text-lg text-gray-300 dark:text-gray-700">
        {text}
      </div>
    </div>
  );

  // Renders the interview questions
  const renderInterviewQuestions = (questions) => (
    <div className="bg-gray-800 dark:bg-white rounded-2xl shadow-xl p-6 mb-8">
      <h3 className="text-2xl font-bold mb-4 text-pink-400 dark:text-pink-600">
        <span className="font-extrabold">Potential Interview Questions</span>
      </h3>
      <ol className="list-decimal ml-6 text-lg text-gray-300 dark:text-gray-700 space-y-2">
        {questions.map((question, index) => (
          <li key={index}>{question}</li>
        ))}
      </ol>
      {questions.length > 0 && questions.length < maxQuestions && (
        <div className="mt-6 text-center">
          <button
            onClick={handleMoreQuestions}
            disabled={loadingQuestions}
            className={`px-6 py-3 text-lg font-semibold rounded-full transition-all duration-300 transform hover:-translate-y-1 bg-pink-600 hover:bg-pink-700 text-white shadow-lg
            ${loadingQuestions ? 'bg-gray-600 cursor-not-allowed' : ''}`}
          >
            {loadingQuestions ? 'Adding more...' : 'Add 5 More Questions'}
          </button>
        </div>
      )}
    </div>
  );
  
  // Renders the improved resume summary
  const renderResumeSummary = (text) => (
    <div className="bg-gray-800 dark:bg-white rounded-2xl shadow-xl p-6 mb-8">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-2xl font-bold text-green-400 dark:text-green-600">
          <span className="font-extrabold">Improved Resume Summary</span>
        </h3>
        <button
          onClick={handleImproveResumeSummary}
          disabled={loadingSummary}
          className={`p-2 rounded-full transition-all duration-300 transform hover:scale-110
          bg-gray-700 dark:bg-gray-300 text-gray-100 dark:text-gray-900
          ${loadingSummary ? 'cursor-not-allowed opacity-50' : ''}`}
          aria-label="Refresh summary"
        >
          <svg xmlns="[http://www.w3.org/2000/svg](http://www.w3.org/2000/svg)" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-refresh-cw">
            <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.79 2.8L3 8" />
            <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.79-2.8L21 16" />
            <path d="M17 16h4v4" />
            <path d="M3 8h4V4" />
          </svg>
        </button>
      </div>
      <p className="text-lg text-gray-300 dark:text-gray-700">
        {text}
      </p>
    </div>
  );

  // A helper to render the prominent loading message box
  const renderMessageBox = (message) => (
    <div className="bg-gray-800 dark:bg-white rounded-2xl shadow-xl p-6 mb-8 text-center text-xl font-semibold text-gray-300 dark:text-gray-700 flex items-center justify-center">
      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-blue-400 dark:text-blue-600" xmlns="[http://www.w3.org/2000/svg](http://www.w3.org/2000/svg)" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
      {message}
    </div>
  );

  const baseButtonClass = "px-8 py-4 text-xl font-bold rounded-full transition-all duration-300 transform hover:-translate-y-1";

  // Determine which loading message to show
  const activeLoading = (loadingAnalysis && 'analysis') || (loadingCoverLetter && 'cover letter') || (loadingQuestions && 'interview questions') || (loadingSummary && 'resume summary');

  return (
    <div className="min-h-screen bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900 p-4 sm:p-8 flex flex-col items-center transition-colors duration-500">
      <div className="w-full max-w-6xl">
        <header className="text-center mb-12 relative">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-blue-400 dark:text-blue-600 mb-2 tracking-tight">
            Resume Analyzer
          </h1>
          <p className="text-lg text-gray-400 dark:text-gray-600">
            Paste your resume and a job description to get instant feedback.
          </p>
          <button
            onClick={() => setIsDarkMode(!isDarkMode)}
            className="absolute top-0 right-0 p-3 rounded-full bg-gray-800 dark:bg-gray-200 text-white dark:text-gray-800 transition-colors duration-500"
            aria-label="Toggle dark mode"
          >
            {isDarkMode ? (
              <svg xmlns="[http://www.w3.org/2000/svg](http://www.w3.org/2000/svg)" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-sun">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2" />
                <path d="M12 20v2" />
                <path d="M4.93 4.93l1.41 1.41" />
                <path d="M17.66 17.66l1.41 1.41" />
                <path d="M2 12h2" />
                <path d="M20 12h2" />
                <path d="M4.93 19.07l1.41-1.41" />
                <path d="M17.66 6.34l1.41-1.41" />
              </svg>
            ) : (
              <svg xmlns="[http://www.w3.org/2000/svg](http://www.w3.org/2000/svg)" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-moon">
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              </svg>
            )}
          </button>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
          <div className="bg-gray-800 dark:bg-white rounded-2xl shadow-xl p-6 flex flex-col">
            <label htmlFor="resume-textarea" className="block text-xl font-semibold mb-3 text-gray-200 dark:text-gray-800">
              Your Resume
            </label>
            {/* New drag-and-drop zone with expanded file type support message */}
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors duration-300
                ${isDragging ? 'border-blue-500 bg-blue-900/20' : 'border-gray-600 dark:border-gray-400'}`}
            >
              <p className="text-gray-400 dark:text-gray-600">
                Drag & Drop your resume file here (.txt, .pdf, .docx)
              </p>
              <p className="text-gray-500 text-sm dark:text-gray-500 mt-1">
                Note: Automatic parsing for .pdf and .docx is not yet supported. Please copy and paste the content from your .pdf or .docx file.
              </p>
            </div>
            <textarea
              id="resume-textarea"
              className="w-full h-80 p-4 mt-4 bg-gray-700 text-gray-100 dark:bg-gray-300 dark:text-gray-900 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste your resume here..."
            />
          </div>

          <div className="bg-gray-800 dark:bg-white rounded-2xl shadow-xl p-6 flex flex-col">
            <label htmlFor="job-description-textarea" className="block text-xl font-semibold mb-3 text-gray-200 dark:text-gray-800">
              Job Description
            </label>
            <textarea
              id="job-description-textarea"
              className="w-full h-80 p-4 bg-gray-700 text-gray-100 dark:bg-gray-300 dark:text-gray-900 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the job description here..."
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
          <button
            onClick={handleAnalyze}
            disabled={loadingAnalysis || activeLoading}
            className={`${baseButtonClass} bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white shadow-lg
              ${loadingAnalysis ? 'bg-gray-600 dark:bg-gray-400 cursor-not-allowed' : ''}`}
          >
            Analyze Resume
          </button>
          <button
            onClick={handleGenerateCoverLetter}
            disabled={loadingCoverLetter || activeLoading}
            className={`${baseButtonClass} bg-purple-600 hover:bg-purple-700 active:bg-purple-800 text-white shadow-lg
              ${loadingCoverLetter ? 'bg-gray-600 dark:bg-gray-400 cursor-not-allowed' : ''}`}
          >
            ✨ Cover Letter
          </button>
          <button
            onClick={handleGenerateInterviewQuestions}
            disabled={loadingQuestions || activeLoading}
            className={`${baseButtonClass} bg-pink-600 hover:bg-pink-700 active:bg-pink-800 text-white shadow-lg
              ${loadingQuestions ? 'bg-gray-600 dark:bg-gray-400 cursor-not-allowed' : ''}`}
          >
            ✨ Interview Questions
          </button>
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <button
                onClick={handleImproveResumeSummary}
                disabled={loadingSummary || activeLoading}
                className={`w-full px-6 py-4 text-xl font-bold rounded-full transition-all duration-300 transform hover:-translate-y-1 bg-green-600 hover:bg-green-700 active:bg-green-800 text-white shadow-lg
                ${loadingSummary ? 'bg-gray-600 dark:bg-gray-400 cursor-not-allowed' : ''}`}
              >
                ✨ Improve Summary
              </button>
              <div className="flex items-center gap-2">
                <label htmlFor="word-count" className="text-lg font-semibold text-gray-200 dark:text-gray-800">
                  Words:
                </label>
                <select
                  id="word-count"
                  value={summaryWordCount}
                  onChange={(e) => setSummaryWordCount(Number(e.target.value))}
                  className="p-2 rounded-xl bg-gray-700 text-gray-100 dark:bg-gray-300 dark:text-gray-900"
                >
                  <option value={20}>20</option>
                  <option value={40}>40</option>
                  <option value={80}>80</option>
                  <option value={100}>100</option>
                  <option value={120}>120</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Display the custom error modal */}
        <ErrorModal message={error} onClose={() => setError(null)} />

        {/* Display prominent loading message while any feature is active */}
        {activeLoading && renderMessageBox(`Please wait, generating your ${activeLoading}...`)}

        {/* Display results based on which state has content */}
        {analysisResult && renderAnalysis(analysisResult)}
        {coverLetter && renderCoverLetter(coverLetter)}
        {interviewQuestions.length > 0 && renderInterviewQuestions(interviewQuestions)}
        {resumeSummary && renderResumeSummary(resumeSummary)}
      </div>
    </div>
  );
};

export default App;