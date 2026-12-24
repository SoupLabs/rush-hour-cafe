export const SCENARIOS = [
  {
    name: "Normal day",
    options: { baristas: 4, crowd: 36 },
  },
  {
    name: "The trainee",
    options: { baristas: 4, crowd: 32, trainee: true },
  },
  {
    name: "Break time",
    options: { baristas: 5, crowd: 36, breakTime: true },
  },
  {
    name: "Too many people",
    options: { baristas: 4, crowd: 55, comeBack: true },
  },
];
