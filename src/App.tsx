import { Navigate, Route, Routes } from 'react-router-dom'
import { Entrar } from './telas/Entrar'
import { Estante } from './telas/Estante'
import { RotaPrivada } from './telas/RotaPrivada'

export function App() {
  return (
    <Routes>
      <Route path="/entrar" element={<Entrar />} />
      <Route path="/" element={<RotaPrivada><Estante /></RotaPrivada>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
