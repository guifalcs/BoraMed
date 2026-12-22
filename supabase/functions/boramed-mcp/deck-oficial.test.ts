import { assertEquals } from '@std/assert'
import { mudancaOficial } from './deck-oficial.ts'

Deno.test('oficial: sem o campo ou sem mudança, mantém o deck', () => {
  assertEquals(mudancaOficial(undefined, true, 'u1'), null)
  assertEquals(mudancaOficial(undefined, false, 'u1'), null)
  assertEquals(mudancaOficial(true, true, 'u1'), null)
})

Deno.test('oficial: true tira o dono, false devolve ao usuário', () => {
  assertEquals(mudancaOficial(true, false, 'u1'), { oficial: true, user_id: null })
  assertEquals(mudancaOficial(false, true, 'u1'), { oficial: false, user_id: 'u1' })
})
