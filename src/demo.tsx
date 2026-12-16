import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/tokens.css'
import './styles/componentes.css'
import { Abas, type Aba } from './components/Abas'
import { Botao } from './components/Botao'
import { Campo } from './components/Campo'
import { Seletor } from './components/Seletor'
import { Cartao } from './components/Cartao'
import { Capa } from './components/Capa'
import { Coracao } from './components/Coracao'
import { Estrelas } from './components/Estrelas'
import { FolhaAnotacao } from './components/FolhaAnotacao'
import { Intensidade } from './components/Intensidade'
import { Progresso } from './components/Progresso'
import { Logo } from './components/Logo'

// contagens de exemplo, apenas para a demonstração
const FILTROS: Aba[] = ([
  ['todos', 12], ['favoritos', 3], ['lendo', 2], ['quero ler', 4], ['lidos', 5], ['relendo', 1], ['abandonei', 0],
] as [string, number][]).map(([rotulo, contagem]) => ({ id: rotulo, rotulo, contagem }))

function Demo() {
  const [ativa, setAtiva] = useState('favoritos')
  const [ordem, setOrdem] = useState('mais recentes')
  const [nota, setNota] = useState(3.5)
  const [favorito, setFavorito] = useState(true)
  const [intensidade, setIntensidade] = useState<number | null>(3)
  return (
    <main className="demo bg-spheral">
      <div className="demo__conteudo">
        <h1 className="title">componentes</h1>
        <Cartao>
          <h2 className="title">logo</h2>
          <div className="demo__linha">
            <Logo variante="vertical" largura={200} />
            <Logo variante="horizontal" largura={260} />
            <Logo variante="simbolo" largura={64} />
          </div>
        </Cartao>
        <Cartao>
          <h2 className="title">abas</h2>
          <Abas rotulo="filtros da estante" abas={FILTROS} ativa={ativa} aoMudar={setAtiva} />
        </Cartao>
        <Cartao>
          <h2 className="title">botões</h2>
          <div className="demo__linha">
            <Botao variante="principal">+ novo livro</Botao>
            <Botao>cancelar</Botao>
          </div>
        </Cartao>
        <Cartao>
          <h2 className="title">campos e seletores</h2>
          <div className="demo__linha">
            <Campo rotulo="buscar" placeholder="título ou autoria" />
            <Seletor rotulo="ordenar" opcoes={['mais recentes', 'título', 'nota']} valor={ordem} aoMudar={setOrdem} />
          </div>
        </Cartao>
        <Cartao costura>
          <h2 className="title">cartão com costura e nota em estrelas</h2>
          <div className="demo__linha">
            <Estrelas valor={nota} aoMudar={setNota} />
            <Estrelas valor={2.5} />
            <Estrelas valor={0} />
          </div>
        </Cartao>
        <Cartao>
          <h2 className="title">progresso e favorito</h2>
          <div className="demo__linha">
            <div className="demo__bloco"><Progresso paginaAtual={186} totalPaginas={300} /></div>
            <Coracao ativo={favorito} aoMudar={setFavorito} />
            <Coracao ativo={false} />
          </div>
        </Cartao>
        <Cartao>
          <h2 className="title">intensidade e folha de anotação</h2>
          <div className="demo__linha">
            <Intensidade valor={intensidade} aoMudar={setIntensidade} />
            <Intensidade valor={4} />
            <Intensidade valor={null} />
          </div>
          <FolhaAnotacao tipo="trecho" pagina={42} texto={'capitu, no fundo, já era capitu\nmuito antes de mim'} intensidade={intensidade} />
        </Cartao>
        <Cartao>
          <h2 className="title">capas</h2>
          <div className="demo__linha">
            <Capa titulo="dom casmurro" favorito />
            <Capa titulo="o cortiço" />
          </div>
        </Cartao>
      </div>
    </main>
  )
}

createRoot(document.getElementById('raiz') as HTMLElement).render(<Demo />)
