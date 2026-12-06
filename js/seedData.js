(function (global) {
  'use strict';

  function buildSeedData() {
    return {
      version: 1,
      departments: [
        { id: 'dept_islamic', name: 'Arabic & Islamic Studies', code: 'AIS' },
        { id: 'dept_languages', name: 'Languages & Humanities', code: 'LHM' },
        { id: 'dept_urdu', name: 'Urdu & Classical Literature', code: 'UCL' }
      ],
      subjects: [
        { id: 'sub_fiqh', code: 'AIS-201', name: 'Fiqh Al-Muamalat (فقه المعاملات)', departmentId: 'dept_islamic', defaultLanguage: 'ar' },
        { id: 'sub_hadith', code: 'AIS-204', name: 'Usul Al-Hadith & Translation', departmentId: 'dept_islamic', defaultLanguage: 'ar' },
        { id: 'sub_english', code: 'LHM-102', name: 'Academic English & Rhetoric', departmentId: 'dept_languages', defaultLanguage: 'en' },
        { id: 'sub_malayalam', code: 'LHM-108', name: 'Malayalam Sahithyam (മലയാള സാഹിത്യം)', departmentId: 'dept_languages', defaultLanguage: 'ml' },
        { id: 'sub_urdu', code: 'UCL-301', name: 'Urdu Adab & Nazm (اردو ادب اور نظم)', departmentId: 'dept_urdu', defaultLanguage: 'ur' },
        { id: 'sub_history', code: 'LHM-205', name: 'Kerala Islamic Heritage (കേരള ഇസ്ലാമിക ചരിത്രം)', departmentId: 'dept_languages', defaultLanguage: 'ml' }
      ],
      users: [
        {
          id: 'usr_admin',
          name: 'Dr. Tariq Al-Mansoor',
          email: 'admin@azharboard.edu',
          password: 'admin123',
          role: 'admin',
          active: true,
          departmentId: '',
          assignedSubjectIds: []
        },
        {
          id: 'usr_hod_arabic',
          name: 'Dr. Khalid Al-Azhari',
          email: 'hod.arabic@azharboard.edu',
          password: 'hod123',
          role: 'hod',
          active: true,
          departmentId: 'dept_islamic',
          assignedSubjectIds: ['sub_fiqh', 'sub_hadith']
        },
        {
          id: 'usr_hod_lang',
          name: 'Dr. Fathima Beevi',
          email: 'hod.lang@azharboard.edu',
          password: 'hod123',
          role: 'hod',
          active: true,
          departmentId: 'dept_languages',
          assignedSubjectIds: ['sub_english', 'sub_malayalam', 'sub_history']
        },
        {
          id: 'usr_teacher_ahmad',
          name: 'Ustadh Ahmad Nadwi',
          email: 'ahmad@azharboard.edu',
          password: 'teacher123',
          role: 'teacher',
          active: true,
          departmentId: 'dept_islamic',
          assignedSubjectIds: ['sub_fiqh', 'sub_hadith', 'sub_urdu']
        },
        {
          id: 'usr_teacher_aisha',
          name: 'Dr. Aisha Rahman',
          email: 'aisha@azharboard.edu',
          password: 'teacher123',
          role: 'teacher',
          active: true,
          departmentId: 'dept_languages',
          assignedSubjectIds: ['sub_english']
        },
        {
          id: 'usr_teacher_zainab',
          name: 'Ustadha Zainab Kutty',
          email: 'zainab@azharboard.edu',
          password: 'teacher123',
          role: 'teacher',
          active: true,
          departmentId: 'dept_languages',
          assignedSubjectIds: ['sub_malayalam', 'sub_history']
        }
      ],
      papers: [
        {
          id: 'pap_ar_fiqh',
          examTitle: 'Annual Final Examination 2026',
          academicTerm: '2026-27 • Semester IV',
          departmentId: 'dept_islamic',
          subjectId: 'sub_fiqh',
          language: 'ar',
          duration: '3 Hours (٣ ساعات)',
          generalInstructions: 'أجب عن جميع الأسئلة بوضوح، مع مراعاة كتابة الآيات والأحاديث مضبوطة بالشكل.',
          status: 'submitted',
          createdBy: 'usr_teacher_ahmad',
          updatedBy: 'usr_teacher_ahmad',
          createdAt: '2026-12-01T09:30:00Z',
          updatedAt: '2026-12-04T11:15:00Z',
          reviewComments: [
            {
              id: 'cmt_1',
              authorId: 'usr_teacher_ahmad',
              authorName: 'Ustadh Ahmad Nadwi',
              authorRole: 'teacher',
              text: 'Completed full Arabic entry with tashkeel and submitted for HoD proofreading.',
              action: 'submitted',
              createdAt: '2026-12-04T11:15:00Z'
            }
          ],
          sections: [
            {
              id: 'sec_ar_1',
              title: 'القسم الأول: الأسئلة القصيرة والمفاهيم',
              instructions: 'أجب عن الأسئلة الآتية باختصار دقيق:',
              language: 'ar',
              numberingStyle: 'arabic',
              questions: [
                {
                  id: 'q_ar_1',
                  language: 'ar',
                  dir: 'rtl',
                  marks: 5,
                  html: 'عرّف <b>عقد البيع</b> في الفقه الإسلامي، واذكر أركانه الثلاثة مع التمثيل.',
                  proofStatus: 'clean',
                  proofNote: '',
                  subQuestions: []
                },
                {
                  id: 'q_ar_2',
                  language: 'ar',
                  dir: 'rtl',
                  marks: 5,
                  html: 'ما الفرق بين <u>الربا</u> و<u>المرابحة</u> للآمر بالشراء؟ وضّح إجابتك بمثال تطبيقي.',
                  proofStatus: 'check',
                  proofNote: 'Please verify formatting of underlined terms before final approval.',
                  subQuestions: []
                }
              ]
            },
            {
              id: 'sec_ar_2',
              title: 'القسم الثاني: الأسئلة المقالية',
              instructions: 'اختر موضوعًا واضحًا واكتب فيه بالتفصيل:',
              language: 'ar',
              numberingStyle: 'arabic',
              questions: [
                {
                  id: 'q_ar_3',
                  language: 'ar',
                  dir: 'rtl',
                  marks: 15,
                  html: 'اشرح أحكام <b>خيار الشرط</b> و<b>خيار العيب</b> في المعاملات المعاصرة، مبيّنًا أثرهما في استقرار العقود.',
                  proofStatus: 'clean',
                  proofNote: '',
                  subQuestions: [
                    { id: 'sq_ar_3a', label: 'أ', language: 'ar', dir: 'rtl', marks: 7, html: 'تعريف خيار الشرط ومدته عند الفقهاء.' },
                    { id: 'sq_ar_3b', label: 'ب', language: 'ar', dir: 'rtl', marks: 8, html: 'شروط ثبوت خيار العيب في البيوع الإلكترونية.' }
                  ]
                }
              ]
            }
          ]
        },
        {
          id: 'pap_ml_sahithyam',
          examTitle: 'Semester III Board Examination 2026',
          academicTerm: '2026-27 • Semester III',
          departmentId: 'dept_languages',
          subjectId: 'sub_malayalam',
          language: 'ml',
          duration: '2 Hours 30 Minutes',
          generalInstructions: 'എല്ലാ വിഭാഗങ്ങളിലെയും നിർദ്ദേശങ്ങൾ ശ്രദ്ധാപൂർവ്വം വായിച്ച് വ്യക്തമായ കൈപ്പടയിൽ ഉത്തരമെഴുതുക.',
          status: 'revision',
          createdBy: 'usr_teacher_zainab',
          updatedBy: 'usr_hod_lang',
          createdAt: '2026-11-28T10:00:00Z',
          updatedAt: '2026-12-03T16:40:00Z',
          reviewComments: [
            {
              id: 'cmt_ml_1',
              authorId: 'usr_teacher_zainab',
              authorName: 'Ustadha Zainab Kutty',
              authorRole: 'teacher',
              text: 'Submitted Malayalam literature paper for review.',
              action: 'submitted',
              createdAt: '2026-12-02T14:00:00Z'
            },
            {
              id: 'cmt_ml_2',
              authorId: 'usr_hod_lang',
              authorName: 'Dr. Fathima Beevi',
              authorRole: 'hod',
              text: 'Returned for revision: Please clarify the mark split in Section B Question 2 and check spelling of കുമാരനാശാൻ.',
              action: 'revision',
              createdAt: '2026-12-03T16:40:00Z'
            }
          ],
          sections: [
            {
              id: 'sec_ml_1',
              title: 'വിഭാഗം എ — ഹ്രസ്വ ഉത്തര ചോദ്യങ്ങൾ',
              instructions: 'താഴെ പറയുന്നവയ്ക്ക് ഒന്നോ രണ്ടോ വാക്യങ്ങളിൽ ഉത്തരം എഴുതുക:',
              language: 'ml',
              numberingStyle: 'numeric',
              questions: [
                {
                  id: 'q_ml_1',
                  language: 'ml',
                  dir: 'ltr',
                  marks: 4,
                  html: 'മലയാള ഭാഷയുടെ വികാസത്തിൽ <b>മണിപ്രവാള</b> സാഹിത്യത്തിനുള്ള പങ്ക് വ്യക്തമാക്കുക.',
                  proofStatus: 'clean',
                  proofNote: '',
                  subQuestions: []
                },
                {
                  id: 'q_ml_2',
                  language: 'ml',
                  dir: 'ltr',
                  marks: 6,
                  html: '<i>വീണപൂവ്</i> എന്ന കാവ്യത്തിലൂടെ <b>കുമാരനാശാൻ</b> അവതരിപ്പിക്കുന്ന ജീവിതദർശനം ചർച്ച ചെയ്യുക.',
                  proofStatus: 'check',
                  proofNote: 'HoD Note: Confirm whether this question should be 6 marks or split into (a) and (b).',
                  subQuestions: []
                }
              ]
            },
            {
              id: 'sec_ml_2',
              title: 'വിഭാഗം ബി — ഉപന്യാസ ചോദ്യങ്ങൾ',
              instructions: 'വിശദമായി ഉത്തരമെഴുതുക:',
              language: 'ml',
              numberingStyle: 'numeric',
              questions: [
                {
                  id: 'q_ml_3',
                  language: 'ml',
                  dir: 'ltr',
                  marks: 15,
                  html: 'ആധുനിക മലയാള ചെറുകഥയുടെ വളർച്ചയിൽ വൈക്കം മുഹമ്മദ് ബഷീറിന്റെ സംഭാവനകൾ വിലയിരുത്തുക.',
                  proofStatus: 'clean',
                  proofNote: '',
                  subQuestions: []
                }
              ]
            }
          ]
        },
        {
          id: 'pap_ur_adab',
          examTitle: 'Annual Board Examination 2026',
          academicTerm: '2026-27 • Final Term',
          departmentId: 'dept_urdu',
          subjectId: 'sub_urdu',
          language: 'ur',
          duration: '3 گھنٹے (3 Hours)',
          generalInstructions: 'تمام سوالات کے جوابات صاف اور خوشخط تحریر کریں۔ ہر سوال کے نمبر سامنے درج ہیں۔',
          status: 'approved',
          createdBy: 'usr_teacher_ahmad',
          updatedBy: 'usr_admin',
          createdAt: '2026-11-20T08:00:00Z',
          updatedAt: '2026-12-01T15:10:00Z',
          reviewComments: [
            {
              id: 'cmt_ur_1',
              authorId: 'usr_teacher_ahmad',
              authorName: 'Ustadh Ahmad Nadwi',
              authorRole: 'teacher',
              text: 'Typed full Urdu Nazm & Nasr paper.',
              action: 'submitted',
              createdAt: '2026-11-24T10:20:00Z'
            },
            {
              id: 'cmt_ur_2',
              authorId: 'usr_admin',
              authorName: 'Dr. Tariq Al-Mansoor',
              authorRole: 'admin',
              text: 'Proofread and approved for official PDF and DOCX printing.',
              action: 'approved',
              createdAt: '2026-12-01T15:10:00Z'
            }
          ],
          sections: [
            {
              id: 'sec_ur_1',
              title: 'حصہ الف: مختصر سوالات',
              instructions: 'درج ذیل سوالات کے مختصر اور جامع جوابات تحریر کریں:',
              language: 'ur',
              numberingStyle: 'numeric',
              questions: [
                {
                  id: 'q_ur_1',
                  language: 'ur',
                  dir: 'rtl',
                  marks: 5,
                  html: '<b>علامہ اقبال</b> کی نظم نگاری میں <i>خودی</i> کے تصور کی اہمیت بیان کیجیے۔',
                  proofStatus: 'corrected',
                  proofNote: 'Verified Nastaliq spacing and italics.',
                  subQuestions: []
                },
                {
                  id: 'q_ur_2',
                  language: 'ur',
                  dir: 'rtl',
                  marks: 5,
                  html: '<u>مرزا غالب</u> کے خطوط اردو نثر میں کیوں سنگِ میل مانے جاتے ہیں؟ دو نکات تحریر کریں۔',
                  proofStatus: 'clean',
                  proofNote: '',
                  subQuestions: []
                }
              ]
            },
            {
              id: 'sec_ur_2',
              title: 'حصہ ب: تفصیلی سوالات',
              instructions: 'مفصل جواب تحریر کریں:',
              language: 'ur',
              numberingStyle: 'numeric',
              questions: [
                {
                  id: 'q_ur_3',
                  language: 'ur',
                  dir: 'rtl',
                  marks: 15,
                  html: 'اردو مرثیہ نگاری کے ارتقاء پر میر انیس اور مرزا دبیر کی خدمات کا تقابلی جائزہ پیش کیجیے۔',
                  proofStatus: 'clean',
                  proofNote: '',
                  subQuestions: []
                }
              ]
            }
          ]
        },
        {
          id: 'pap_en_bilingual',
          examTitle: 'Mid-Term Proficiency Assessment 2026',
          academicTerm: '2026-27 • Semester I',
          departmentId: 'dept_languages',
          subjectId: 'sub_english',
          language: 'en',
          duration: '2 Hours',
          generalInstructions: 'Answer all sections. Pay close attention to bilingual translation passages in Section B.',
          status: 'draft',
          createdBy: 'usr_teacher_aisha',
          updatedBy: 'usr_teacher_aisha',
          createdAt: '2026-12-05T07:45:00Z',
          updatedAt: '2026-12-05T08:10:00Z',
          reviewComments: [],
          sections: [
            {
              id: 'sec_en_1',
              title: 'Section A — Academic Writing & Analysis',
              instructions: 'Answer both questions cleanly with clear thesis statements.',
              language: 'en',
              numberingStyle: 'numeric',
              questions: [
                {
                  id: 'q_en_1',
                  language: 'en',
                  dir: 'ltr',
                  marks: 10,
                  html: 'Analyze the rhetorical structure of an argumentative essay. Explain how <b>ethos</b>, <i>pathos</i>, and <u>logos</u> work together.',
                  proofStatus: 'clean',
                  proofNote: '',
                  subQuestions: [
                    { id: 'sq_en_1a', label: 'a', language: 'en', dir: 'ltr', marks: 5, html: 'Define each rhetorical appeal with a concise example.' },
                    { id: 'sq_en_1b', label: 'b', language: 'en', dir: 'ltr', marks: 5, html: 'Identify common logical fallacies (e.g., H<sub>2</sub>O analogy fallacy / false equivalence).' }
                  ]
                }
              ]
            },
            {
              id: 'sec_en_2',
              title: 'Section B — Arabic-to-English Translation (ترجمة)',
              instructions: 'Translate the Arabic passage below into idiomatic academic English:',
              language: 'ar',
              numberingStyle: 'numeric',
              questions: [
                {
                  id: 'q_en_2',
                  language: 'ar',
                  dir: 'rtl',
                  marks: 10,
                  html: 'إنَّ طلبَ العلمِ فريضةٌ على كلِّ طالبٍ، وبهِ ترتقي الأممُ وتُبنى الحضاراتُ على أساسٍ من الحكمةِ والأخلاقِ.',
                  proofStatus: 'clean',
                  proofNote: '',
                  subQuestions: []
                }
              ]
            }
          ]
        }
      ]
    };
  }

  global.AzharSeedData = { buildSeedData };
})(window);
