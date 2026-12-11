window.ABOUT_GAME_DATA = {
  xpPerLevel: 20,
  levels: [
    {
      id: "origins",
      title: "Origins",
      subtitle: "The red certificate",
      intro: "I started school in Baku. Open the door to see where my story begins.",
      profileTitle: "School No. 94, Baku",
      reveal: [
        "I went to School No. 94 in Baku.",
        "I graduated with an honors diploma, the red certificate.",
      ],
      challenge: {
        type: "door",
        instruction: "Click the glowing door to enter.",
      },
    },
    {
      id: "entrance-exam",
      title: "Entrance Exam Boss",
      subtitle: "Three questions, one clear",
      intro: "Three quick questions about me. Get them right to clear the boss.",
      profileTitle: "Electrical Engineering at ADA",
      reveal: [
        "I scored 666.3 on the national university entrance exam (DIM).",
        "I am studying Electrical Engineering at ADA University.",
      ],
      challenge: {
        type: "quiz",
        questions: [
          {
            prompt: "Which sport do I play?",
            options: ["Basketball", "Football", "Tennis"],
            answer: 1,
          },
          {
            prompt: "What was my score on the DIM entrance exam?",
            options: ["636.3", "606.3", "666.3"],
            answer: 2,
          },
          {
            prompt: "What am I studying at ADA University?",
            options: ["Computer Science", "Electrical Engineering", "Mechanical Engineering"],
            answer: 1,
          },
        ],
      },
    },
    {
      id: "circuit-lab",
      title: "Circuit Lab",
      subtitle: "Make the output 1",
      intro: "Time to connect the inputs. Set each gate output to 1.",
      profileTitle: "Skills and hands-on projects",
      reveal: [
        "I am a beginner in Python and use Excel at an intermediate level.",
        "I have worked with logic gates and LEGO robotics.",
      ],
      challenge: {
        type: "circuits",
        gates: [
          { name: "AND", rule: "Both inputs need to be on." },
          { name: "OR", rule: "At least one input needs to be on." },
          { name: "XOR", rule: "Exactly one input needs to be on." },
        ],
      },
    },
    {
      id: "community-quest",
      title: "Community Quest",
      subtitle: "Five orbs, fifteen seconds",
      intro: "I have 15 seconds to collect five knowledge orbs. Click Start, then grab them before time runs out.",
      profileTitle: "Learning with other people",
      reveal: [
        "I am a member of the Azerbaijan Engineers Union.",
        "I take part in internships and volunteering.",
        "Through Hour of AI, I taught kids the basics of coding.",
      ],
      challenge: {
        type: "orbs",
        count: 5,
        seconds: 15,
      },
    },
    {
      id: "free-time",
      title: "Free Time",
      subtitle: "Three penalty shots",
      intro: "Three shots, one keeper guessing a corner. Let's see how many I can score.",
      profileTitle: "Off the clock",
      reveal: [
        "I play football and enjoy video games.",
      ],
      challenge: {
        type: "penalty",
        shots: 3,
        corners: ["Top left", "Top right", "Bottom left", "Bottom right"],
      },
    },
  ],
};
