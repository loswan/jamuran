import {
  JAMATH_LEVELS,
  JamathLevelId,
  MathQuestion,
  QuestionUserAnswer,
  RichMathQuestion,
} from '../types/game';

export const MATH_QUESTIONS: MathQuestion[] = [
  {
    id: 1,
    prompt: "Berapa hasil dari penjumlahan ini?",
    operation: "-3 + 5",
    start: -3,
    step: 5,
    answer: 2,
    explanation: "Mulai dari titik -3, lalu melangkah ke kanan (+) sebanyak 5 satuan. Berhenti di angka 2.",
    conceptNote: "Penjumlahan (+) artinya bergerak ke arah KANAN pada garis bilangan."
  },
  {
    id: 2,
    prompt: "Berapa hasil dari pengurangan ini?",
    operation: "2 - 4",
    start: 2,
    step: -4,
    answer: -2,
    explanation: "Mulai dari titik 2, lalu melangkah ke kiri (-) sebanyak 4 satuan. Berhenti di angka -2.",
    conceptNote: "Pengurangan (-) artinya bergerak ke arah KIRI pada garis bilangan."
  },
  {
    id: 3,
    prompt: "Berapa hasil dari penjumlahan ini?",
    operation: "-4 + 7",
    start: -4,
    step: 7,
    answer: 3,
    explanation: "Mulai dari titik -4, bergerak ke kanan (+) sebanyak 7 satuan. Berhenti di angka 3.",
    conceptNote: "Mulai di daerah negatif, bergerak ke kanan melewati angka 0 menuju positif."
  },
  {
    id: 4,
    prompt: "Berapa hasil dari pengurangan ini?",
    operation: "-1 - 3",
    start: -1,
    step: -3,
    answer: -4,
    explanation: "Mulai dari titik -1, lalu bergerak makin ke kiri (-) sebanyak 3 satuan. Berhenti di angka -4.",
    conceptNote: "Negatif dikurangi bilangan positif membuat nilainya semakin ke kiri (semakin negatif)."
  },
  {
    id: 5,
    prompt: "Berapa hasil dari penjumlahan ini?",
    operation: "-2 + 2",
    start: -2,
    step: 2,
    answer: 0,
    explanation: "Mulai dari titik -2, melangkah ke kanan (+) sebanyak 2 satuan. Berhenti tepat di angka netral 0!",
    conceptNote: "Dua bilangan berlawanan tanda jika dijumlahkan menghasilkan 0."
  },
  {
    id: 6,
    prompt: "Berapa hasil dari pengurangan ini?",
    operation: "1 - 5",
    start: 1,
    step: -5,
    answer: -4,
    explanation: "Mulai dari titik 1, melangkah ke kiri (-) sebanyak 5 satuan. Berhenti di angka -4.",
    conceptNote: "Karena pengurangan lebih besar dari titik awal, hasilnya jatuh ke wilayah negatif."
  },
  {
    id: 7,
    prompt: "Berapa hasil dari penjumlahan ini?",
    operation: "-5 + 4",
    start: -5,
    step: 4,
    answer: -1,
    explanation: "Mulai dari titik -5, melangkah ke kanan (+) sebanyak 4 satuan. Berhenti di angka -1.",
    conceptNote: "Maju ke kanan mendekati angka nol."
  },
  {
    id: 8,
    prompt: "Berapa hasil dari pengurangan ini?",
    operation: "3 - 5",
    start: 3,
    step: -5,
    answer: -2,
    explanation: "Mulai dari titik 3, melangkah ke kiri (-) sebanyak 5 satuan. Berhenti di angka -2.",
    conceptNote: "Melangkah 3 satuan sampai nol, lalu lanjut 2 satuan lagi ke kiri sehingga berada di -2."
  }
];

export const JAMUR_COMMANDS = [
  {
    id: 'gagak' as const,
    name: 'JAMUR GAGAK',
    javaneseName: 'Jamur Gagak (Gaok-gaok)',
    description: 'Mengepakkan kedua tangan seperti sayap burung gagak sambil bersuara gaok-gaok!',
    actionInstruction: 'Kepakkan sayapmu seperti burung gagak gaok-gaok!',
    duration: 11.6
  },
  {
    id: 'kethek' as const,
    name: 'JAMUR KETHEK',
    javaneseName: 'Jamur Kethek (Kethek Menek)',
    description: 'Menirukan monyet lincah memanjat dahan pohon dan bergaya ceria!',
    actionInstruction: 'Tirukan monyet memanjat pohon dan bergaya lucu!',
    duration: 30.8
  },
  {
    id: 'gagang' as const,
    name: 'JAMUR GAGANG',
    javaneseName: 'Jamur Gagang (Tangkai Pohon)',
    description: 'Berdiri tegak dengan satu kaki seperti tangkai jamur atau dahan pohon tanpa goyah!',
    actionInstruction: 'Angkat satu kakimu dan pertahankan keseimbangan!',
    duration: 3.5
  },
  {
    id: 'payung' as const,
    name: 'JAMUR PAYUNG',
    javaneseName: 'Jamur Payung (Payungan)',
    description: 'Merentangkan kedua tangan ke atas membentuk lengkungan payung yang megah!',
    actionInstruction: 'Rentangkan tangan ke atas seperti payung pelindung hujan!',
    duration: 3.5
  },
  {
    id: 'meja_kursi' as const,
    name: 'JAMUR MEJA KURSI',
    javaneseName: 'Jamur Meja Kursi',
    description: 'Jongkok mantap dengan tangan di lutut menjadi kursi atau meja yang kokoh!',
    actionInstruction: 'Jongkok dengan kokoh membentuk meja dan kursi!',
    duration: 3.5
  }
];

const LEVEL_DEFAULT_FEEDBACK: Record<
  JamathLevelId,
  { correct: string; wrong: string }
> = {
  1: {
    correct:
      'Betul! Kamu berhasil memahami konsep dasar bilangan bulat dengan tepat.',
    wrong:
      'Belum tepat! Yuk, ingat kembali konsep bilangan positif, nol, dan bilangan negatif.',
  },
  2: {
    correct:
      'Benar! Kamu berhasil mengklasifikasikan bilangan berdasarkan sifatnya dengan tepat.',
    wrong:
      'Belum tepat! Periksa kembali tanda dan sifat (genap/ganjil) setiap bilangan.',
  },
  3: {
    correct:
      'Benar! Kamu berhasil menyelesaikan tantangan operasi bilangan bulat dengan tepat.',
    wrong:
      'Belum tepat! Yuk, periksa kembali aturan operasi bilangan bulat yang digunakan.',
  },
  4: {
    correct:
      'Benar! Kamu berhasil merepresentasikan konsep bilangan bulat dengan tepat.',
    wrong:
      'Belum tepat! Coba perhatikan kembali hubungan antara informasi dan bentuk representasinya.',
  },
  5: {
    correct:
      'Benar! Kamu berhasil menghubungkan konsep bilangan bulat untuk menyelesaikan masalah.',
    wrong:
      'Belum tepat! Coba baca kembali informasi soal dan periksa perhitungan langkah demi langkah.',
  },
};

function makeLevelQuestion(
  level: JamathLevelId,
  data: Omit<
    RichMathQuestion,
    'level' | 'levelName' | 'indicator' | 'basePoints' | 'feedbackCorrect' | 'feedbackWrong'
  > & {
    feedbackCorrect?: string;
    feedbackWrong?: string;
  }
): RichMathQuestion {
  const meta = JAMATH_LEVELS[level];
  const fallback = LEVEL_DEFAULT_FEEDBACK[level];
  return {
    ...data,
    level: meta.id,
    levelName: meta.name,
    indicator: meta.indicator,
    basePoints: meta.basePoints,
    feedbackCorrect: data.feedbackCorrect ?? fallback.correct,
    feedbackWrong: data.feedbackWrong ?? fallback.wrong,
  };
}

export const LEVEL_QUESTIONS: RichMathQuestion[] = [
  // =========================================================
  // LEVEL 1 – Jamur Kancing (Indikator 1: Menyatakan kembali konsep)
  // 6 soal: No. 1–4 MULTIPLE_CHOICE, No. 5–6 TRUE_FALSE
  // =========================================================
  makeLevelQuestion(1, {
    id: 1,
    format: 'MULTIPLE_CHOICE',
    prompt: 'Bilangan bulat merupakan kumpulan bilangan yang terdiri atas...',
    options: [
      { key: 'A', text: 'Bilangan asli dan pecahan' },
      { key: 'B', text: 'Bilangan positif, nol, dan bilangan negatif' },
      { key: 'C', text: 'Bilangan positif dan bilangan pecahan' },
      { key: 'D', text: 'Bilangan cacah dan bilangan desimal' },
    ],
    correctAnswer: 'B',
    feedbackCorrect:
      'Betul! Bilangan bulat terdiri atas bilangan negatif, nol, dan positif. Contohnya −4, −1, 0, 2, dan 5.',
    feedbackWrong:
      'Belum tepat! Ingat, bilangan bulat memiliki tiga bagian utama, yaitu bilangan negatif, nol, dan positif.',
  }),
  makeLevelQuestion(1, {
    id: 2,
    format: 'MULTIPLE_CHOICE',
    prompt: 'Pernyataan yang tepat mengenai bilangan nol adalah....',
    options: [
      { key: 'A', text: 'Nol termasuk bilangan positif' },
      { key: 'B', text: 'Nol termasuk bilangan negatif' },
      { key: 'C', text: 'Nol bukan bilangan positif maupun negatif' },
      { key: 'D', text: 'Nol merupakan bilangan positif dan negatif sekaligus' },
    ],
    correctAnswer: 'C',
    feedbackCorrect:
      'Betulll! Nol bukan bilangan positif maupun negatif. Nol merupakan bilangan bulat yang menjadi titik acuan antara bilangan negatif dan positif.',
    feedbackWrong:
      'Belum tepat! Nol tidak termasuk kelompok bilangan positif maupun negatif.',
  }),
  makeLevelQuestion(1, {
    id: 3,
    format: 'MULTIPLE_CHOICE',
    prompt:
      'Suhu suatu daerah tercatat −3°C. Pernyataan yang tepat untuk menjelaskan suhu tersebut adalah ....',
    options: [
      { key: 'A', text: 'Suhu berada tiga derajat di atas nol' },
      { key: 'B', text: 'Suhu berada tiga derajat di bawah nol' },
      { key: 'C', text: 'Suhu sama dengan nol derajat' },
      { key: 'D', text: 'Suhu berada tiga derajat di atas 3°C' },
    ],
    correctAnswer: 'B',
    feedbackCorrect:
      'Yeyyy, benar! Suhu −3°C berarti suhu berada 3°C di bawah 0°C. Tanda negatif menunjukkan posisi suhu terhadap titik nol.',
    feedbackWrong:
      'Coba perhatikan tanda negatif pada suhu tersebut. Tanda itu menunjukkan bahwa suhu berada di atas atau di bawah nol?',
  }),
  makeLevelQuestion(1, {
    id: 4,
    format: 'MULTIPLE_CHOICE',
    prompt:
      'Manakah penjelasan yang paling tepat mengenai hubungan bilangan positif, negatif, dan nol?',
    options: [
      {
        key: 'A',
        text: 'Bilangan positif lebih kecil dari nol, sedangkan bilangan negatif lebih besar dari nol.',
      },
      {
        key: 'B',
        text: 'Bilangan positif lebih besar dari nol, sedangkan bilangan negatif lebih kecil dari nol.',
      },
      {
        key: 'C',
        text: 'Bilangan positif, negatif, dan nol memiliki nilai yang sama.',
      },
      {
        key: 'D',
        text: 'Bilangan nol lebih kecil daripada semua bilangan negatif.',
      },
    ],
    correctAnswer: 'B',
    feedbackCorrect:
      'Luar biasa! Bilangan positif memiliki nilai lebih besar dari nol, sedangkan bilangan negatif memiliki nilai lebih kecil dari nol. Nol berada di antara keduanya.',
    feedbackWrong:
      'Masih belum tepat! Coba ingat kembali kedudukan bilangan positif dan negatif terhadap nol.',
  }),
  makeLevelQuestion(1, {
    id: 5,
    format: 'TRUE_FALSE',
    prompt: 'Bilangan −9 merupakan bilangan positif karena memiliki angka 9.',
    correctAnswer: 'SALAH',
    feedbackCorrect:
      'Betul! Bilangan −9 termasuk bilangan negatif karena memiliki tanda minus (−) di depannya.',
    feedbackWrong:
      'Masih belum tepat! Bilangan −9 merupakan bilangan negatif karena memiliki tanda minus (−) di depannya.',
  }),
  makeLevelQuestion(1, {
    id: 6,
    format: 'TRUE_FALSE',
    prompt: 'Bilangan +7 dan −7 sama-sama termasuk bilangan bulat.',
    correctAnswer: 'BENAR',
    feedbackCorrect:
      'Betul! Keduanya termasuk bilangan bulat. +7 merupakan bilangan positif, sedangkan −7 merupakan bilangan negatif.',
    feedbackWrong:
      'Masih belum tepat! Bilangan positif dan negatif sama-sama termasuk bagian dari bilangan bulat.',
  }),

  // =========================================================
  // LEVEL 2 – Jamur Tiram (Indikator 2: Mengklasifikasikan objek)
  // 13 soal: No. 7–11 MULTIPLE_CHOICE, No. 12–15 TRUE_FALSE,
  //          No. 16–17 MATCHING, No. 18–19 GROUPING
  // =========================================================
  makeLevelQuestion(2, {
    id: 7,
    format: 'MULTIPLE_CHOICE',
    prompt:
      'Kelompok bilangan yang seluruhnya merupakan bilangan bulat negatif adalah ....',
    options: [
      { key: 'A', text: '−5, −3, −1, 0' },
      { key: 'B', text: '−7, −4, −2, −1' },
      { key: 'C', text: '1, 2, 3, 4' },
      { key: 'D', text: '−3, 0, 2, 5' },
    ],
    correctAnswer: 'B',
    feedbackCorrect:
      'Benar! Semua bilangan pada pilihan tersebut memiliki tanda negatif.',
    feedbackWrong:
      'Belum tepat! Perhatikan tanda setiap bilangan. Bilangan negatif memiliki tanda minus di depannya.',
  }),
  makeLevelQuestion(2, {
    id: 8,
    format: 'MULTIPLE_CHOICE',
    prompt:
      'Kelompok bilangan yang seluruhnya merupakan bilangan bulat positif adalah ....',
    options: [
      { key: 'A', text: '−2, −4, −6' },
      { key: 'B', text: '0, 2, 4' },
      { key: 'C', text: '1, 3, 5, 7' },
      { key: 'D', text: '−1, 0, 1' },
    ],
    correctAnswer: 'C',
    feedbackCorrect:
      'Benar! Semua bilangan pada pilihan tersebut merupakan bilangan positif.',
    feedbackWrong:
      'Belum tepat! Bilangan positif merupakan bilangan yang nilainya lebih besar dari nol.',
  }),
  makeLevelQuestion(2, {
    id: 9,
    format: 'MULTIPLE_CHOICE',
    prompt:
      'Diketahui kumpulan bilangan −4, −2, 0, 3, dan 6. Bilangan yang termasuk kelompok bilangan negatif adalah ....',
    options: [
      { key: 'A', text: '−4 dan −2' },
      { key: 'B', text: '0 dan 3' },
      { key: 'C', text: '3 dan 6' },
      { key: 'D', text: '−2 dan 6' },
    ],
    correctAnswer: 'A',
    feedbackCorrect:
      'Benar! −4 dan −2 termasuk bilangan negatif karena nilainya kurang dari nol.',
    feedbackWrong:
      'Belum tepat! Perhatikan kembali bilangan yang nilainya kurang dari nol.',
  }),
  makeLevelQuestion(2, {
    id: 10,
    format: 'MULTIPLE_CHOICE',
    prompt:
      'Diketahui bilangan −5, −2, 0, 3, dan 6. Kelompok bilangan yang termasuk bilangan positif adalah ....',
    options: [
      { key: 'A', text: '−5 dan −2' },
      { key: 'B', text: '−2 dan 0' },
      { key: 'C', text: '3 dan 6' },
      { key: 'D', text: '−5, 0, dan 3' },
    ],
    correctAnswer: 'C',
    feedbackCorrect:
      'Benar! 3 dan 6 merupakan bilangan positif karena nilainya lebih besar dari nol.',
    feedbackWrong:
      'Belum tepat! Ingat bahwa bilangan positif memiliki nilai lebih besar dari nol.',
  }),
  makeLevelQuestion(2, {
    id: 11,
    format: 'MULTIPLE_CHOICE',
    prompt:
      'Kelompok bilangan yang seluruhnya merupakan bilangan ganjil adalah ....',
    options: [
      { key: 'A', text: '−6, −4, 0, 2' },
      { key: 'B', text: '−5, −3, 1, 7' },
      { key: 'C', text: '−8, −2, 3, 5' },
      { key: 'D', text: '0, 1, 3, 5' },
    ],
    correctAnswer: 'B',
    feedbackCorrect:
      'Benar! Semua bilangan pada pilihan tersebut termasuk bilangan ganjil.',
    feedbackWrong: 'Belum tepat! Bilangan ganjil tidak habis dibagi dua.',
  }),
  makeLevelQuestion(2, {
    id: 12,
    format: 'TRUE_FALSE',
    prompt:
      'Kelompok bilangan −8, −6, dan −2 seluruhnya merupakan bilangan negatif.',
    correctAnswer: 'BENAR',
    feedbackCorrect:
      'Benar! Ketiga bilangan tersebut memiliki nilai kurang dari nol.',
    feedbackWrong:
      'Belum tepat! Perhatikan tanda pada ketiga bilangan tersebut.',
  }),
  makeLevelQuestion(2, {
    id: 13,
    format: 'TRUE_FALSE',
    prompt: 'Bilangan −10, −4, 0, dan 8 seluruhnya merupakan bilangan genap.',
    correctAnswer: 'BENAR',
    feedbackCorrect: 'Benar! Semua bilangan tersebut habis dibagi dua.',
    feedbackWrong:
      'Belum tepat! Periksa kembali apakah setiap bilangan habis dibagi dua.',
  }),
  makeLevelQuestion(2, {
    id: 14,
    format: 'TRUE_FALSE',
    prompt:
      'Kelompok bilangan −4, 0, 2, dan 6 seluruhnya merupakan bilangan positif.',
    correctAnswer: 'SALAH',
    feedbackCorrect:
      'Benar! Pernyataan tersebut salah karena −4 merupakan bilangan negatif dan 0 bukan bilangan positif.',
    feedbackWrong:
      'Belum tepat! Periksa apakah semua bilangan tersebut lebih besar dari nol.',
  }),
  makeLevelQuestion(2, {
    id: 15,
    format: 'TRUE_FALSE',
    prompt: 'Bilangan −7, −3, 1, dan 5 seluruhnya merupakan bilangan ganjil.',
    correctAnswer: 'BENAR',
    feedbackCorrect:
      'Benar! Semua bilangan tersebut termasuk bilangan ganjil.',
    feedbackWrong:
      'Belum tepat! Perhatikan sifat pembagian setiap bilangan dengan dua.',
  }),
  makeLevelQuestion(2, {
    id: 16,
    format: 'MATCHING',
    prompt: 'Pasangkan kumpulan bilangan berikut dengan kelompok yang sesuai!',
    pairs: [
      {
        leftId: '1',
        leftText: '−5, −3, −1',
        rightId: 'B',
        rightText: 'Bilangan negatif',
      },
      {
        leftId: '2',
        leftText: '2, 4, 6',
        rightId: 'A',
        rightText: 'Bilangan positif',
      },
      {
        leftId: '3',
        leftText: '0',
        rightId: 'C',
        rightText: 'Bilangan nol',
      },
    ],
    correctAnswer: '1-B, 2-A, 3-C',
    feedbackCorrect:
      'Benar! Kamu berhasil memasangkan setiap kumpulan bilangan dengan kelompoknya.',
    feedbackWrong:
      'Belum tepat! Perhatikan tanda dan nilai setiap bilangan sebelum memasangkannya.',
  }),
  makeLevelQuestion(2, {
    id: 17,
    format: 'MATCHING',
    prompt: 'Pasangkan bilangan berikut dengan dua sifat yang sesuai!',
    pairs: [
      {
        leftId: '1',
        leftText: '−6',
        rightId: 'C',
        rightText: 'Negatif dan genap',
      },
      {
        leftId: '2',
        leftText: '8',
        rightId: 'A',
        rightText: 'Positif dan genap',
      },
      {
        leftId: '3',
        leftText: '−5',
        rightId: 'B',
        rightText: 'Negatif dan ganjil',
      },
      {
        leftId: '4',
        leftText: '7',
        rightId: 'D',
        rightText: 'Positif dan ganjil',
      },
    ],
    correctAnswer: '1-C, 2-A, 3-B, 4-D',
    feedbackCorrect:
      'Benar! Kamu berhasil mengidentifikasi dua sifat pada setiap bilangan.',
    feedbackWrong:
      'Belum tepat! Perhatikan tanda bilangan dan sifat genap atau ganjilnya.',
  }),
  makeLevelQuestion(2, {
    id: 18,
    format: 'GROUPING',
    prompt:
      'Perhatikan kumpulan bilangan berikut: −7, 4, −2, 8, −5, 3. Kelompokkan bilangan tersebut ke dalam bilangan negatif dan bilangan positif!',
    categories: [
      { id: 'negatif', label: 'Bilangan negatif' },
      { id: 'positif', label: 'Bilangan positif' },
    ],
    items: [
      { id: 'i1', value: '−7', categoryId: 'negatif' },
      { id: 'i2', value: '4', categoryId: 'positif' },
      { id: 'i3', value: '−2', categoryId: 'negatif' },
      { id: 'i4', value: '8', categoryId: 'positif' },
      { id: 'i5', value: '−5', categoryId: 'negatif' },
      { id: 'i6', value: '3', categoryId: 'positif' },
    ],
    correctAnswer: 'Negatif: −7, −2, −5 | Positif: 4, 8, 3',
    feedbackCorrect:
      'Benar! Kamu berhasil mengelompokkan bilangan berdasarkan tanda dan nilainya.',
    feedbackWrong:
      'Belum tepat! Perhatikan kembali apakah setiap bilangan lebih besar atau lebih kecil dari nol.',
  }),
  makeLevelQuestion(2, {
    id: 19,
    format: 'GROUPING',
    prompt:
      'Perhatikan kumpulan bilangan berikut: −9, −6, −3, 2, 5, 8, 11. Kelompokkan bilangan tersebut ke dalam bilangan genap dan bilangan ganjil!',
    categories: [
      { id: 'genap', label: 'Bilangan genap' },
      { id: 'ganjil', label: 'Bilangan ganjil' },
    ],
    items: [
      { id: 'i1', value: '−9', categoryId: 'ganjil' },
      { id: 'i2', value: '−6', categoryId: 'genap' },
      { id: 'i3', value: '−3', categoryId: 'ganjil' },
      { id: 'i4', value: '2', categoryId: 'genap' },
      { id: 'i5', value: '5', categoryId: 'ganjil' },
      { id: 'i6', value: '8', categoryId: 'genap' },
      { id: 'i7', value: '11', categoryId: 'ganjil' },
    ],
    correctAnswer: 'Genap: −6, 2, 8 | Ganjil: −9, −3, 5, 11',
    feedbackCorrect:
      'Benar! Kamu berhasil mengelompokkan bilangan berdasarkan sifat genap dan ganjil.',
    feedbackWrong:
      'Belum tepat! Periksa kembali setiap bilangan berdasarkan keterbagiannya dengan dua.',
  }),

  // =========================================================
  // LEVEL 3 – Jamur Enoki (Indikator 3: Menerapkan konsep secara algoritmik)
  // 11 soal: No. 20–24 MULTIPLE_CHOICE, No. 25–27 SHORT_ANSWER,
  //          No. 28 MULTI_BLANK, No. 29–30 SHORT_ANSWER
  // =========================================================
  makeLevelQuestion(3, {
    id: 20,
    format: 'MULTIPLE_CHOICE',
    prompt: 'Hasil dari (-7) + 4 adalah ....',
    options: [
      { key: 'A', text: '−11' },
      { key: 'B', text: '−3' },
      { key: 'C', text: '3' },
      { key: 'D', text: '11' },
    ],
    correctAnswer: 'B',
  }),
  makeLevelQuestion(3, {
    id: 21,
    format: 'MULTIPLE_CHOICE',
    prompt: 'Hasil dari 8 - (-5) adalah ....',
    options: [
      { key: 'A', text: '3' },
      { key: 'B', text: '−3' },
      { key: 'C', text: '13' },
      { key: 'D', text: '−13' },
    ],
    correctAnswer: 'C',
  }),
  makeLevelQuestion(3, {
    id: 22,
    format: 'MULTIPLE_CHOICE',
    prompt: 'Hasil dari (-6) + (-8) adalah ....',
    options: [
      { key: 'A', text: '−14' },
      { key: 'B', text: '−2' },
      { key: 'C', text: '2' },
      { key: 'D', text: '14' },
    ],
    correctAnswer: 'A',
  }),
  makeLevelQuestion(3, {
    id: 23,
    format: 'MULTIPLE_CHOICE',
    prompt: 'Hasil dari 9 - (-5) + (-3) adalah ....',
    options: [
      { key: 'A', text: '1' },
      { key: 'B', text: '7' },
      { key: 'C', text: '11' },
      { key: 'D', text: '17' },
    ],
    correctAnswer: 'C',
  }),
  makeLevelQuestion(3, {
    id: 24,
    format: 'MULTIPLE_CHOICE',
    prompt:
      'Raka mengerjakan operasi berikut: (-7) + 4 = -11. Apakah jawaban Raka sudah benar?',
    options: [
      { key: 'A', text: 'Benar, karena kedua bilangan dijumlahkan' },
      { key: 'B', text: 'Salah, karena hasil yang tepat adalah −3.' },
      { key: 'C', text: 'Benar, karena bilangan negatif selalu menghasilkan negatif' },
      { key: 'D', text: 'Salah, karena hasil yang tepat adalah 11' },
    ],
    correctAnswer: 'B',
  }),
  makeLevelQuestion(3, {
    id: 25,
    format: 'SHORT_ANSWER',
    prompt: '(-9) + 6 = ....',
    correctAnswer: '-3',
    acceptedAnswers: ['-3', '(-9) + 6 = -3', '-9 + 6 = -3'],
  }),
  makeLevelQuestion(3, {
    id: 26,
    format: 'SHORT_ANSWER',
    prompt: 'Hasil dari 12 - (-4) adalah ....',
    correctAnswer: '16',
    acceptedAnswers: ['16', '+16', '12 - (-4) = 16', '12-(-4)=16'],
  }),
  makeLevelQuestion(3, {
    id: 27,
    format: 'SHORT_ANSWER',
    prompt: 'Tentukan hasil dari: (-5) + 8 - 4 = ....',
    correctAnswer: '-1',
    acceptedAnswers: ['-1', '(-5) + 8 - 4 = -1', '-5 + 8 - 4 = -1'],
  }),
  makeLevelQuestion(3, {
    id: 28,
    format: 'MULTI_BLANK',
    prompt:
      'Lengkapilah rantai operasi berikut!\n[ISI ANGKA AWAL & OPERATOR PANAH DARI GAMBAR NO. 28 DI SINI]\nTentukan hasil pada ketiga kotak secara berurutan!',
    blanks: [
      { id: 'box-1', label: 'Kotak 1', acceptedAnswers: ['-4'], placeholder: '...' },
      { id: 'box-2', label: 'Kotak 2', acceptedAnswers: ['-7'], placeholder: '...' },
      { id: 'box-3', label: 'Kotak 3', acceptedAnswers: ['2'], placeholder: '...' },
    ],
    correctAnswer: '-4, -7, 2',
  }),
  makeLevelQuestion(3, {
    id: 29,
    format: 'SHORT_ANSWER',
    prompt:
      'Suhu di suatu daerah pada pagi hari adalah −4°C. Pada siang hari, suhu meningkat 7°C. Berapakah suhu pada siang hari?',
    correctAnswer: '3°C',
    acceptedAnswers: [
      '3',
      '3°C',
      '3 °C',
      '3 C',
      '3 derajat',
      '3 derajat celcius',
      '3 derajat celsius',
      '-4 + 7 = 3',
      '-4 + 7 = 3°C',
    ],
  }),
  makeLevelQuestion(3, {
    id: 30,
    format: 'SHORT_ANSWER',
    prompt:
      'Seekor ikan berada pada kedalaman 6 meter di bawah permukaan laut. Ikan tersebut naik sejauh 4 meter, kemudian turun kembali sejauh 5 meter. Di posisi berapakah ikan tersebut sekarang terhadap permukaan laut?',
    correctAnswer: '-6 + 4 - 5 = -7',
    acceptedAnswers: [
      '-7',
      '-7 m',
      '-7 meter',
      '7 meter di bawah permukaan laut',
      '7 m di bawah permukaan laut',
      '7 di bawah permukaan laut',
      '-6 + 4 - 5 = -7',
      '-6 + 4 - 5 = -7 meter',
      '-6 + 4 - 5 = -7 m',
    ],
  }),

  // =========================================================
  // LEVEL 4 – Jamur Shiitake (Indikator 4: Merepresentasikan konsep)
  // 10 soal: No. 31–36 MULTIPLE_CHOICE, No. 37 SHORT_ANSWER,
  //          No. 38 MULTI_BLANK, No. 39–40 MATCHING
  // =========================================================
  makeLevelQuestion(4, {
    id: 31,
    format: 'MULTIPLE_CHOICE',
    prompt:
      '−5 — −4 — −3 — −2 — −1 — 0 — 1 — 2 — 3\nJika seseorang bergerak dari angka −3 ke kanan sebanyak 5 langkah, ia akan berhenti pada angka ....',
    options: [
      { key: 'A', text: '−8' },
      { key: 'B', text: '−2' },
      { key: 'C', text: '2' },
      { key: 'D', text: '3' },
    ],
    correctAnswer: 'C',
  }),
  makeLevelQuestion(4, {
    id: 32,
    format: 'MULTIPLE_CHOICE',
    prompt:
      '−4 → −3 → −2 → −1 → 0 → 1\nIlustrasi tersebut menunjukkan pergerakan dari −4 ke arah ....',
    options: [
      { key: 'A', text: 'Kiri sebanyak 5 langkah' },
      { key: 'B', text: 'Kanan sebanyak 5 langkah' },
      { key: 'C', text: 'Kiri sebanyak 3 langkah' },
      { key: 'D', text: 'Kanan sebanyak 3 langkah' },
    ],
    correctAnswer: 'B',
  }),
  makeLevelQuestion(4, {
    id: 33,
    format: 'MULTIPLE_CHOICE',
    prompt:
      'Suhu suatu daerah adalah 6°C di bawah nol. Jika dituliskan dalam bentuk bilangan bulat, suhu tersebut dinyatakan dengan ....',
    options: [
      { key: 'A', text: '6' },
      { key: 'B', text: '60' },
      { key: 'C', text: '0' },
      { key: 'D', text: '−6' },
    ],
    correctAnswer: 'D',
  }),
  makeLevelQuestion(4, {
    id: 34,
    format: 'MULTIPLE_CHOICE',
    prompt:
      'Sebuah lift berada di lantai −2. Kemudian lift naik 4 lantai. Bentuk operasi matematika yang sesuai adalah ....',
    options: [
      { key: 'A', text: '−2 + 4' },
      { key: 'B', text: '2 + 4' },
      { key: 'C', text: '−2 − 4' },
      { key: 'D', text: '2 − 4' },
    ],
    correctAnswer: 'A',
  }),
  makeLevelQuestion(4, {
    id: 35,
    format: 'MULTIPLE_CHOICE',
    prompt:
      'Perhatikan bentuk operasi berikut!\n−3 + 5 = 2\nGambaran yang sesuai pada garis bilangan adalah ....',
    options: [
      { key: 'A', text: 'Mulai dari −3, bergerak 5 langkah ke kanan' },
      { key: 'B', text: 'Mulai dari −3, bergerak 5 langkah ke kiri' },
      { key: 'C', text: 'Mulai dari 5, bergerak 3 langkah ke kiri' },
      { key: 'D', text: 'Mulai dari 2, bergerak 5 langkah ke kanan' },
    ],
    correctAnswer: 'A',
  }),
  makeLevelQuestion(4, {
    id: 36,
    format: 'MULTIPLE_CHOICE',
    prompt:
      'Perhatikan situasi berikut!\nDoni berdiri pada posisi angka −2 di garis bilangan. Ia kemudian bergerak 4 langkah ke kiri.\nManakah hasil yang sesuai?',
    options: [
      { key: 'A', text: '−2 + 4 = 2' },
      { key: 'B', text: '−2 − 4 = −6' },
      { key: 'C', text: '−2 + 4 = −6' },
      { key: 'D', text: '−2 − 4 = 2' },
    ],
    correctAnswer: 'B',
  }),
  makeLevelQuestion(4, {
    id: 37,
    format: 'SHORT_ANSWER',
    prompt:
      'Sebuah lift berada di lantai 5. Lift tersebut turun 8 lantai.\nTuliskan operasi matematika yang menggambarkan peristiwa tersebut!',
    correctAnswer: '5 - 8 = -3',
    acceptedAnswers: [
      '5 - 8 = -3',
      '5-8=-3',
      '5 - 8',
      '5 + (-8) = -3',
      '-3',
      'lantai -3',
    ],
  }),
  makeLevelQuestion(4, {
    id: 38,
    format: 'MULTI_BLANK',
    prompt:
      'Perhatikan operasi berikut!\n−4 + 7 = 3\nLengkapilah kalimat berikut:\nTitik dimulai dari angka ...., kemudian bergerak ke arah .... sebanyak .... langkah.',
    blanks: [
      { id: 'start', label: 'Angka awal', acceptedAnswers: ['-4'], placeholder: 'angka' },
      {
        id: 'direction',
        label: 'Arah gerak',
        acceptedAnswers: ['kanan', 'ke kanan'],
        placeholder: 'kiri/kanan',
      },
      {
        id: 'steps',
        label: 'Jumlah langkah',
        acceptedAnswers: ['7', '7 langkah'],
        placeholder: 'jumlah',
      },
    ],
    correctAnswer: '-4, kanan, 7',
  }),
  makeLevelQuestion(4, {
    id: 39,
    format: 'MATCHING',
    prompt: 'Pasangkan ilustrasi berikut dengan bilangan bulat yang tepat!',
    pairs: [
      {
        leftId: '1',
        leftText: 'Suhu 7°C di atas nol',
        rightId: 'C',
        rightText: '7',
      },
      {
        leftId: '2',
        leftText: 'Suhu 4°C di bawah nol',
        rightId: 'A',
        rightText: '−4',
      },
      {
        leftId: '3',
        leftText: 'Tidak mengalami perubahan suhu dari titik nol',
        rightId: 'B',
        rightText: '0',
      },
    ],
    correctAnswer: '1-C, 2-A, 3-B',
  }),
  makeLevelQuestion(4, {
    id: 40,
    format: 'MATCHING',
    prompt: 'Pasangkan operasi berikut dengan hasil yang tepat!',
    pairs: [
      {
        leftId: '1',
        leftText: '−3 + 6',
        rightId: 'B',
        rightText: '3',
      },
      {
        leftId: '2',
        leftText: '5 + (−8)',
        rightId: 'C',
        rightText: '−3',
      },
      {
        leftId: '3',
        leftText: '−4 − 2',
        rightId: 'A',
        rightText: '−6',
      },
    ],
    correctAnswer: '1-B, 2-C, 3-A',
  }),

  // =========================================================
  // LEVEL 5 – Jamur Merang (Indikator 5: Menghubungkan konsep)
  // 10 soal: No. 41–43 MULTIPLE_CHOICE, No. 44–45 SHORT_ANSWER,
  //          No. 46–47 TRUE_FALSE, No. 48–50 SHORT_ANSWER
  // =========================================================
  makeLevelQuestion(5, {
    id: 41,
    format: 'MULTIPLE_CHOICE',
    prompt:
      'Suhu di kota A adalah −3°C, sedangkan suhu di kota B adalah 5°C. Selisih suhu kedua kota tersebut adalah ....',
    options: [
      { key: 'A', text: '2°C' },
      { key: 'B', text: '5°C' },
      { key: 'C', text: '8°C' },
      { key: 'D', text: '−8°C' },
    ],
    correctAnswer: 'C',
  }),
  makeLevelQuestion(5, {
    id: 42,
    format: 'MULTIPLE_CHOICE',
    prompt:
      'Sebuah lift berada di lantai −2. Lift tersebut naik 5 lantai, kemudian turun 3 lantai. Posisi akhir lift adalah ....',
    options: [
      { key: 'A', text: '−4' },
      { key: 'B', text: '0' },
      { key: 'C', text: '1' },
      { key: 'D', text: '6' },
    ],
    correctAnswer: 'B',
  }),
  makeLevelQuestion(5, {
    id: 43,
    format: 'MULTIPLE_CHOICE',
    prompt:
      'Seorang pedagang mengalami kerugian Rp15.000 pada hari Senin dan memperoleh keuntungan Rp25.000 pada hari Selasa. Jika kerugian dinyatakan negatif dan keuntungan positif, perubahan keuangan pedagang tersebut adalah ....',
    options: [
      { key: 'A', text: '−40.000' },
      { key: 'B', text: '−10.000' },
      { key: 'C', text: '10.000' },
      { key: 'D', text: '40.000' },
    ],
    correctAnswer: 'C',
  }),
  makeLevelQuestion(5, {
    id: 44,
    format: 'SHORT_ANSWER',
    prompt:
      'Seorang penyelam berada pada kedalaman 15 meter di bawah permukaan laut. Ia naik 6 meter, kemudian turun lagi 4 meter.\nBerapa kedalaman penyelam sekarang?',
    correctAnswer: '-13 meter',
    acceptedAnswers: [
      '-13',
      '-13 m',
      '-13 meter',
      '13 meter di bawah permukaan laut',
      '13 m di bawah permukaan laut',
      '13 di bawah permukaan laut',
      '-15 + 6 - 4 = -13',
      '-15 + 6 - 4 = -13 meter',
      '-15 + 6 - 4 = -13 m',
    ],
  }),
  makeLevelQuestion(5, {
    id: 45,
    format: 'SHORT_ANSWER',
    prompt:
      'Dalam sebuah permainan, kelompok mendapatkan 10 poin untuk setiap kemenangan dan kehilangan 4 poin untuk setiap kekalahan.\nJika kelompok tersebut menang 3 kali dan kalah 2 kali, berapa total poin yang diperoleh?',
    correctAnswer: '22 poin',
    acceptedAnswers: [
      '22',
      '22 poin',
      '22 point',
      '(3 x 10) + (2 x -4) = 22',
      '30 - 8 = 22',
      '30 + (-8) = 22',
    ],
  }),
  makeLevelQuestion(5, {
    id: 46,
    format: 'TRUE_FALSE',
    prompt:
      'Jika suhu awal −4°C meningkat sebesar 6°C, suhu akhirnya adalah −10°C.',
    correctAnswer: 'SALAH',
  }),
  makeLevelQuestion(5, {
    id: 47,
    format: 'TRUE_FALSE',
    prompt:
      'Konsep bilangan bulat dapat digunakan untuk menggambarkan posisi suatu benda terhadap titik acuan, seperti permukaan laut.',
    correctAnswer: 'BENAR',
  }),
  makeLevelQuestion(5, {
    id: 48,
    format: 'SHORT_ANSWER',
    prompt:
      'Sebuah kelompok memperoleh 8 poin pada babak pertama. Pada babak kedua, kelompok kehilangan 5 poin. Pada babak ketiga, kelompok memperoleh 7 poin.\nTuliskan operasi matematika dan tentukan total poin kelompok tersebut!',
    correctAnswer: '8 - 5 + 7 = 10',
    acceptedAnswers: [
      '10',
      '10 poin',
      '8 - 5 + 7 = 10',
      '8-5+7=10',
      '8 - 5 + 7 = 10 poin',
      '8 + (-5) + 7 = 10',
    ],
  }),
  makeLevelQuestion(5, {
    id: 49,
    format: 'SHORT_ANSWER',
    prompt:
      'Perhatikan dua pernyataan berikut!\n- Suhu kota A adalah −2°C\n- Suhu kota B adalah 4°C\nKota manakah yang memiliki suhu lebih tinggi? Berapa selisih suhunya?',
    correctAnswer: 'Kota B, dengan selisih 6°C',
    acceptedAnswers: [
      'kota b, dengan selisih 6°c',
      'kota b dengan selisih 6°c',
      'kota b, selisih 6°c',
      'kota b, selisih 6',
      'kota b, 6°c',
      'kota b 6°c',
      'kota b, 6',
      'kota b 6',
      'kota b dan 6°c',
      'kota b dan 6',
      'b, 6°c',
      'b, 6',
      'b dan 6°c',
      'b dan 6',
    ],
  }),
  makeLevelQuestion(5, {
    id: 50,
    format: 'SHORT_ANSWER',
    prompt:
      'Nadia memiliki tabungan sebesar Rp50.000. Ia membeli alat tulis seharga Rp18.000, kemudian mendapat uang tambahan Rp12.000 dari ibunya. Berapa jumlah uang Nadia sekarang?',
    correctAnswer: '44.000',
    acceptedAnswers: [
      '44000',
      '44.000',
      'rp44000',
      'rp44.000',
      'rp 44000',
      'rp 44.000',
      '50000 - 18000 + 12000 = 44000',
      '50.000 - 18.000 + 12.000 = 44.000',
    ],
  }),
];

/**
 * Normalizes student input for flexible comparison across math formats:
 * converts Unicode minus/dash symbols to ASCII `-`, lowercases, trims,
 * strips trailing sentence punctuation, and normalizes spacing & degree notation.
 */
export function normalizeAnswer(input: string): string {
  return String(input ?? '')
    .replace(/[\u2212\u2013\u2014]/g, '-')
    .replace(/\u00d7/g, 'x')
    .toLowerCase()
    .trim()
    .replace(/\.+$/, '')
    .replace(/\s+/g, ' ')
    .replace(/^-\s+(?=\d)/, '-')
    .replace(/\s*°\s*c\b/g, '°c');
}

function toComparisonVariants(input: string): string[] {
  const norm = normalizeAnswer(input);
  const noThousandDots = norm.replace(/(\d)\.(?=\d{3}(?!\d))/g, '$1');
  const compact = norm.replace(/\s+/g, '');
  const compactNoDots = noThousandDots.replace(/\s+/g, '');
  const noCurrency = compactNoDots.replace(/^rp/, '');
  return Array.from(
    new Set([norm, noThousandDots, compact, compactNoDots, noCurrency])
  );
}

function matchesAcceptedList(
  rawUser: string,
  candidates: string[]
): boolean {
  const userVariants = new Set(toComparisonVariants(rawUser));
  return candidates.some((candidate) =>
    toComparisonVariants(candidate).some((v) => userVariants.has(v))
  );
}

function isPlainRecord(
  value: unknown
): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Validates a user's answer against any RichMathQuestion format.
 */
export function validateQuestionAnswer(
  question: RichMathQuestion,
  userAnswer: QuestionUserAnswer
): boolean {
  switch (question.format) {
    case 'NUMBER_LINE': {
      const candidates = [
        ...(question.correctAnswer ? [question.correctAnswer] : []),
        ...(question.acceptedAnswers ?? []),
      ];
      if (typeof userAnswer === 'number') {
        return matchesAcceptedList(String(userAnswer), candidates);
      }
      if (typeof userAnswer === 'string') {
        return matchesAcceptedList(userAnswer, candidates);
      }
      return false;
    }

    case 'MULTIPLE_CHOICE': {
      if (typeof userAnswer !== 'string' || !question.correctAnswer) {
        return false;
      }
      const normalized = normalizeAnswer(userAnswer).toUpperCase();
      const expectedKey = normalizeAnswer(question.correctAnswer).toUpperCase();
      if (normalized === expectedKey) {
        return true;
      }
      const correctOption = question.options?.find(
        (opt) => opt.key === expectedKey
      );
      if (correctOption) {
        return matchesAcceptedList(userAnswer, [correctOption.text]);
      }
      return false;
    }

    case 'TRUE_FALSE': {
      if (typeof userAnswer !== 'string' || !question.correctAnswer) {
        return false;
      }
      const raw = normalizeAnswer(userAnswer);
      const mapped =
        raw === 'true' ? 'benar' : raw === 'false' ? 'salah' : raw;
      return mapped === normalizeAnswer(question.correctAnswer);
    }

    case 'SHORT_ANSWER': {
      if (typeof userAnswer !== 'string' && typeof userAnswer !== 'number') {
        return false;
      }
      const candidates = [
        ...(question.correctAnswer ? [question.correctAnswer] : []),
        ...(question.acceptedAnswers ?? []),
      ];
      return candidates.length > 0
        ? matchesAcceptedList(String(userAnswer), candidates)
        : false;
    }

    case 'MATCHING': {
      const pairs = question.pairs ?? [];
      if (pairs.length === 0) return false;

      if (typeof userAnswer === 'string') {
        const expected = question.correctAnswer ?? '';
        return expected.length > 0 && matchesAcceptedList(userAnswer, [expected]);
      }

      if (!isPlainRecord(userAnswer)) return false;
      const keys = Object.keys(userAnswer);
      if (keys.length !== pairs.length) return false;

      return pairs.every((pair) => {
        const given = userAnswer[pair.leftId];
        if (typeof given !== 'string') return false;
        return normalizeAnswer(given) === normalizeAnswer(pair.rightId);
      });
    }

    case 'GROUPING': {
      const items = question.items ?? [];
      if (items.length === 0 || !isPlainRecord(userAnswer)) return false;

      const values = Object.values(userAnswer);
      const isCategoryMap = values.some((v) => Array.isArray(v));

      if (isCategoryMap) {
        const categories = question.categories ?? [];
        const assignedIds = new Set<string>();
        let totalSubmitted = 0;

        for (const cat of categories) {
          const entry = userAnswer[cat.id];
          if (!Array.isArray(entry)) return false;
          for (const rawItem of entry) {
            if (typeof rawItem !== 'string') return false;
            totalSubmitted += 1;
            const normItem = normalizeAnswer(rawItem);
            const matched = items.find(
              (item) =>
                item.categoryId === cat.id &&
                (normalizeAnswer(item.id) === normItem ||
                  normalizeAnswer(item.value) === normItem)
            );
            if (!matched) return false;
            assignedIds.add(matched.id);
          }
        }
        return totalSubmitted === items.length && assignedIds.size === items.length;
      }

      // Item-to-category map: { [itemIdOrValue]: categoryId }
      const entries = Object.entries(userAnswer);
      if (entries.length !== items.length) return false;
      const normalizedMap = new Map<string, string>();
      for (const [k, v] of entries) {
        if (typeof v !== 'string') return false;
        normalizedMap.set(normalizeAnswer(k), normalizeAnswer(v));
      }
      return items.every((item) => {
        const given =
          normalizedMap.get(normalizeAnswer(item.id)) ??
          normalizedMap.get(normalizeAnswer(item.value));
        return given === normalizeAnswer(item.categoryId);
      });
    }

    case 'MULTI_BLANK': {
      const blanks = question.blanks ?? [];
      if (blanks.length === 0) return false;

      if (Array.isArray(userAnswer)) {
        if (userAnswer.length !== blanks.length) return false;
        return blanks.every((blank, index) => {
          const value = userAnswer[index];
          return (
            typeof value === 'string' &&
            matchesAcceptedList(value, blank.acceptedAnswers)
          );
        });
      }

      if (isPlainRecord(userAnswer)) {
        return blanks.every((blank) => {
          const value = userAnswer[blank.id];
          return (
            typeof value === 'string' &&
            matchesAcceptedList(value, blank.acceptedAnswers)
          );
        });
      }

      return false;
    }

    default:
      return false;
  }
}
