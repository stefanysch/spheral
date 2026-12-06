import { createClient } from '@supabase/supabase-js'
import { lerConfiguracao } from './configuracao'

const { url, chave } = lerConfiguracao(import.meta.env)

export const supabase = createClient(url, chave)
