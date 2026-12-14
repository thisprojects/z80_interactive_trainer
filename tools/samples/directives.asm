; MACRO, IF, DEFL, HIGH, LOW and the interrupt, rotate-digit and port instructions
DEBUG   EQU 1
count   DEFL 3
print_ch MACRO ch
        LD A, ch
        RST 0x10
        ENDM
two     MACRO first, second
        LD A, first
        LD B, second
        ENDM
        ORG 0x8000
start:  print_ch 'O'
        print_ch 13
        two 1, 2
here:   two count, 4
        IF DEBUG
        LD HL, msg
        ELSE
        LD HL, 0
        ENDIF
        IF DEBUG - 1
        NOP
        ENDIF
        LD A, count
count   DEFL count + 1
        LD B, count
        LD H, HIGH table
        LD L, LOW table
        LD D, HIGH (table + 300)
        LD E, LOW 0x1234
        RLD
        RRD
        LD I, A
        LD A, I
        LD R, A
        LD A, R
        IM 2
        RETI
        RETN
        IN A, (C)
        IN B, (C)
        IN E, (C)
        OUT (0xFE), A
        LD A, table_len
        JP here
msg:    DB "debug", 0
table:  DEFB 3, 1, 4, 1, 5
table_len EQU $ - table
words:  DEFW 0x1234
        DEFS 8
