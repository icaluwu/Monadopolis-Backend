import { QuizQuestion } from '../types';

export const QUESTION_BANK: QuizQuestion[] = [
  {
    id: 'q1',
    text: 'What does EVM stand for in Web3 development?',
    options: ['Ethereum Virtual Machine', 'Ether Valve Mechanism', 'External Vector Model', 'Encrypted Variable Memory'],
    correctOptionIndex: 0,
    category: 'blockchain'
  },
  {
    id: 'q2',
    text: 'Which data structure follows a First-In, First-Out (FIFO) access order?',
    options: ['Stack', 'Queue', 'Binary Tree', 'Heap'],
    correctOptionIndex: 1,
    category: 'cs'
  },
  {
    id: 'q3',
    text: 'What is the primary advantage of Monad blockchain technology?',
    options: ['Proof of Work mining', 'Parallel Execution & High Throughput', 'Single-threaded processing', 'Manual block validation'],
    correctOptionIndex: 1,
    category: 'web3'
  },
  {
    id: 'q4',
    text: 'In JavaScript, which operator checks for strict equality without type coercion?',
    options: ['==', '===', '=', '!='],
    correctOptionIndex: 1,
    category: 'programming'
  },
  {
    id: 'q5',
    text: 'What is the time complexity of searching a target in a balanced Binary Search Tree (BST)?',
    options: ['O(1)', 'O(n)', 'O(log n)', 'O(n log n)'],
    correctOptionIndex: 2,
    category: 'cs'
  },
  {
    id: 'q6',
    text: 'What does JSON stand for?',
    options: ['JavaScript Object Notation', 'Java Standard Output Network', 'Joint Server Online Notation', 'JavaScript Operational Matrix'],
    correctOptionIndex: 0,
    category: 'tech'
  },
  {
    id: 'q7',
    text: 'Which cryptographic hash function generates a 256-bit output commonly used in Ethereum & Bitcoin?',
    options: ['MD5', 'SHA-256', 'DES', 'AES-128'],
    correctOptionIndex: 1,
    category: 'blockchain'
  },
  {
    id: 'q8',
    text: 'If ALL Monads are fast, and MONADOPOLIS runs on Monad, what can be logically inferred?',
    options: ['MONADOPOLIS is fast', 'MONADOPOLIS is slow', 'MONADOPOLIS uses Bitcoin', 'No logical conclusion'],
    correctOptionIndex: 0,
    category: 'logic'
  },
  {
    id: 'q9',
    text: 'Which keyword in Solidity is used to define a function that does not alter smart contract state?',
    options: ['view', 'payable', 'public', 'external'],
    correctOptionIndex: 0,
    category: 'web3'
  },
  {
    id: 'q10',
    text: 'What type of network protocol provides full-duplex communication over a single TCP connection?',
    options: ['HTTP/1.0', 'FTP', 'WebSocket', 'SMTP'],
    correctOptionIndex: 2,
    category: 'tech'
  },
  {
    id: 'q11',
    text: 'Which Git command creates a new branch and immediately switches to it?',
    options: ['git branch new', 'git checkout -b new', 'git commit -b new', 'git push origin new'],
    correctOptionIndex: 1,
    category: 'programming'
  },
  {
    id: 'q12',
    text: 'What is the hex decimal equivalent of the binary number 1111?',
    options: ['A', 'C', 'F', '15'],
    correctOptionIndex: 2,
    category: 'cs'
  }
];

let currentIndex = 0;

export function getNextQuestion(): QuizQuestion {
  const question = QUESTION_BANK[currentIndex % QUESTION_BANK.length];
  currentIndex++;
  return question;
}

export function resetQuestionBankIndex(): void {
  currentIndex = 0;
}
