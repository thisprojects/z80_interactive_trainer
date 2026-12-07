// Reference solutions, one per challenge id. Used by the unit tests only and never
// imported by the app, so they are not included in the shipped bundle.
//
// A lesson's solution is its spoiler hint (that code ships in the app by design, hidden until
// opened), so lessons are added here from lessons.js rather than written out twice.

import lessons from './lessons.js'

export const challengeSolutions = {
  "countdown": "        ORG 0x8000\n        LD A,2\n        CALL 0x1601     ; open the main screen channel\n        LD B,10\nloop:   LD A,B\n        PUSH BC\n        LD C,A\n        LD B,0\n        CALL 0x2D2B\n        CALL 0x2DE3\n        POP BC\n        LD A,13\n        RST 0x10\n        DJNZ loop\n        LD HL,msg\nnext:   LD A,(HL)\n        OR A\n        JR Z,done\n        RST 0x10\n        INC HL\n        JR next\ndone:   HALT\nmsg:    DB \"Liftoff!\",0\n",
  "sum-to-n": "        ORG 0x8000\n        XOR A\nloop:   ADD A,B\n        DJNZ loop\n        HALT\n",
  "multiply": "        ORG 0x8000\n        XOR A\n        INC B\n        DEC B\n        JR Z,done\nloop:   ADD A,C\n        DJNZ loop\ndone:   HALT\n",
  "max-of-two": "        ORG 0x8000\n        CP B\n        JR NC,done\n        LD A,B\ndone:   HALT\n",
  "even-odd": "        ORG 0x8000\n        LD B,1\n        BIT 0,A\n        JR Z,done\n        LD B,0\ndone:   HALT\n",
  "absolute-value": "        ORG 0x8000\n        BIT 7,A\n        JR Z,done\n        NEG\ndone:   HALT\n",
  "fizzbuzz": "        ORG 0x8000\n        LD A,2\n        CALL 0x1601     ; open the main screen channel\n        LD A,B\n        LD (limit),A\n        LD B,1\n        LD C,3\n        LD D,5\nloop:   LD E,0\n        DEC C\n        JR NZ,not3\n        LD C,3\n        SET 0,E\n        LD HL,fizz\n        CALL puts\nnot3:   DEC D\n        JR NZ,not5\n        LD D,5\n        SET 1,E\n        LD HL,buzz\n        CALL puts\nnot5:   LD A,E\n        OR A\n        JR NZ,eol\n        LD A,B\n        PUSH BC\n        PUSH DE\n        LD C,A\n        LD B,0\n        CALL 0x2D2B\n        CALL 0x2DE3\n        POP DE\n        POP BC\neol:    LD A,13\n        RST 0x10\n        LD A,(limit)\n        CP B\n        JR Z,finish\n        INC B\n        JR loop\nfinish: HALT\nputs:   LD A,(HL)\n        OR A\n        RET Z\n        RST 0x10\n        INC HL\n        JR puts\nfizz:   DB \"Fizz\",0\nbuzz:   DB \"Buzz\",0\nlimit:  DB 0\n",
  "fill-memory": "        ORG 0x8000\nloop:   LD (HL),A\n        INC HL\n        DJNZ loop\n        HALT\n",
  "sum-array": "        ORG 0x8000\n        XOR A\nloop:   ADD A,(HL)\n        INC HL\n        DJNZ loop\n        HALT\n",
  "largest-in-array": "        ORG 0x8000\n        LD A,(HL)\n        INC HL\n        DEC B\n        JR Z,done\nloop:   CP (HL)\n        JR NC,skip\n        LD A,(HL)\nskip:   INC HL\n        DJNZ loop\ndone:   HALT\n",
  "count-zeros": "        ORG 0x8000\n        LD C,0\nloop:   LD A,(HL)\n        OR A\n        JR NZ,skip\n        INC C\nskip:   INC HL\n        DJNZ loop\n        HALT\n",
  "string-length": "        ORG 0x8000\n        LD B,0\nloop:   LD A,(HL)\n        OR A\n        JR Z,done\n        INC B\n        INC HL\n        JR loop\ndone:   HALT\n",
  "reverse-string": "        ORG 0x8000\n        LD D,H\n        LD E,L\n        LD C,B\n        LD B,0\n        ADD HL,BC\n        DEC HL\nloop:   LD A,H\n        CP D\n        JR C,done\n        JR NZ,swap\n        LD A,L\n        CP E\n        JR C,done\n        JR Z,done\nswap:   LD A,(DE)\n        LD C,(HL)\n        LD (HL),A\n        LD A,C\n        LD (DE),A\n        INC DE\n        DEC HL\n        JR loop\ndone:   HALT\n",
  "swap-registers": "        ORG 0x8000\n        LD A,B\n        LD B,C\n        LD C,A\n        HALT\n",
  "gcd": "        ORG 0x8000\nloop:   CP B\n        JR Z,done\n        JR C,less\n        SUB B\n        JR loop\nless:   LD C,A\n        LD A,B\n        SUB C\n        LD B,A\n        LD A,C\n        JR loop\ndone:   HALT\n",
  "big-multiply": "        ORG 0x8000\n        LD HL,0\n        LD D,0\n        LD E,C\n        INC B\n        DEC B\n        JR Z,done\nloop:   ADD HL,DE\n        DJNZ loop\ndone:   HALT\n",
  "popcount": "        ORG 0x8000\n        LD B,0\n        LD C,8\nloop:   SRL A\n        JR NC,skip\n        INC B\nskip:   DEC C\n        JR NZ,loop\n        HALT\n",
  "string-compare": "        ORG 0x8000\n        LD HL,first\n        LD DE,second\n        LD B,0\nloop:   LD A,(DE)\n        CP (HL)\n        JR NZ,done\n        OR A\n        JR Z,same\n        INC HL\n        INC DE\n        JR loop\nsame:   LD B,1\ndone:   HALT\nfirst:  DB \"stone\",0\nsecond: DB \"stone\",0\n",
  "bubble-sort": "        ORG 0x8000\n        LD C,B\n        DEC C\nouter:  PUSH HL\n        LD B,C\ninner:  LD A,(HL)\n        INC HL\n        CP (HL)\n        JR C,ok\n        JR Z,ok\n        LD D,(HL)\n        LD (HL),A\n        DEC HL\n        LD (HL),D\n        INC HL\nok:     DJNZ inner\n        POP HL\n        DEC C\n        JR NZ,outer\n        HALT\n",
  "fibonacci": "        ORG 0x8000\n        LD A,2\n        CALL 0x1601     ; open the main screen channel\n        LD B,10\n        LD D,0\n        LD E,1\nloop:   LD A,E\n        PUSH BC\n        PUSH DE\n        LD C,A\n        LD B,0\n        CALL 0x2D2B\n        CALL 0x2DE3\n        POP DE\n        POP BC\n        LD A,' '\n        RST 0x10\n        LD A,E\n        ADD A,D\n        LD D,E\n        LD E,A\n        DJNZ loop\n        HALT\n",
  "prime-check": "        ORG 0x8000\n        LD B,1\n        LD C,A\n        LD D,2\ntry:    LD A,D\n        CP C\n        JR Z,done\n        LD A,C\nrem:    CP D\n        JR C,remdone\n        SUB D\n        JR rem\nremdone: OR A\n        JR Z,composite\n        INC D\n        JR try\ncomposite: LD B,0\ndone:   HALT\n",
  "bcd-total": "        ORG 0x8000\n        XOR A\nloop:   ADD A,(HL)\n        DAA\n        INC HL\n        DJNZ loop\n        HALT\n",
  "record-total": "        ORG 0x8000\n        LD IX,stock\n        LD B,3\n        XOR A\n        LD DE,3\nloop:   ADD A,(IX+1)\n        ADD IX,DE\n        DJNZ loop\n        HALT\nstock:  DB 1,5,100\n        DB 2,7,50\n        DB 3,0,10\n",
  "insert-gap": "        ORG 0x8000\n        ADD HL,BC\n        DEC HL\n        LD D,H\n        LD E,L\n        INC DE\n        LDDR\n        INC HL\n        LD (HL),0\n        HALT\n",
  "bit-reverse": "        ORG 0x8000\n        LD B,8\n        LD C,0\nloop:   RRA\n        RL C\n        DJNZ loop\n        LD A,C\n        HALT\n",
  "direction-table": "        ORG 0x8000\n        LD HL,table\n        LD E,A\n        LD D,0\n        ADD HL,DE\n        ADD HL,DE\n        LD E,(HL)\n        INC HL\n        LD D,(HL)\n        EX DE,HL\n        JP (HL)\ntable:  DW up,down,left,right\nup:     DEC C\n        HALT\ndown:   INC C\n        HALT\nleft:   DEC B\n        HALT\nright:  INC B\n        HALT\n",
  "frame-countdown": "        ORG 0x8000\n        LD A,2\n        CALL 0x1601\n        EI\n        LD B,3\nloop:   LD A,B\n        ADD A,'0'\n        RST 0x10\n        LD A,13\n        RST 0x10\n        HALT\n        DJNZ loop\n        DI\n        LD A,'G'\n        RST 0x10\n        LD A,'o'\n        RST 0x10\n        LD A,'!'\n        RST 0x10\n        HALT\n",
  "xor-checksum": "        ORG 0x8000\n        XOR A\nnext:   XOR (HL)\n        INC HL\n        DJNZ next\n        HALT\n",
  "digit-value": "        ORG 0x8000\n        CALL to_digit\n        LD B,0\n        JR NC,done\n        LD B,1\ndone:   HALT\nto_digit:\n        SUB '0'\n        RET C\n        CP 10\n        CCF\n        RET\n",
  "even-parity": "        ORG 0x8000\n        OR A\n        JP PE,done\n        SET 7,A\ndone:   HALT\n",
  "divide-16": "        ORG 0x8000\n        XOR A\n        LD B,16\nstep:   ADD HL,HL\n        RLA\n        JR C,take\n        CP C\n        JR C,next\ntake:   SUB C\n        INC L\nnext:   DJNZ step\n        HALT\n",
  "add-unique": "        ORG 0x8000\n        LD E,A\n        LD A,(0x9000)\n        OR A\n        JR Z,append\n        LD C,A\n        LD B,0\n        LD HL,0x9001\n        LD A,E\n        CPIR\n        JR Z,ok\nappend: LD A,(0x9000)\n        CP 8\n        JR NC,full\n        LD C,A\n        LD B,0\n        LD HL,0x9001\n        ADD HL,BC\n        LD (HL),E\n        LD HL,0x9000\n        INC (HL)\nok:     LD B,0\n        HALT\nfull:   LD B,1\n        HALT\n",
  "bcd-add": "        ORG 0x8000\n        OR A\nnext:   LD A,(DE)\n        ADC A,(HL)\n        DAA\n        LD (HL),A\n        INC DE\n        INC HL\n        DJNZ next\n        HALT\n",
  "bug-days": "        ORG 0x8000\n        DEC A\n        LD HL,days\n        LD E,A\n        LD D,0\n        ADD HL,DE\n        LD A,(HL)\n        HALT\ndays:   DB 31,28,31,30,31,30\n        DB 31,31,30,31,30,31\n",
}

export const lessonSolutions = Object.fromEntries(lessons.map((l) => [l.id, l.hints.at(-1).code]))

const solutions = { ...lessonSolutions, ...challengeSolutions }

export default solutions
