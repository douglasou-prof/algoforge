import { CREDITO, OVA } from "../content/ova";

/** Crédito de autoria e identificação do OVA, exibido no rodapé. */
export function SobreOva() {
  return (
    <section className="sobre-ova" aria-labelledby="sobre-ova-titulo">
      <h2 id="sobre-ova-titulo">Sobre o OVA</h2>
      <p>
        <strong>OVA {OVA.numero}</strong> · {OVA.titulo}
      </p>
      <p>
        {CREDITO} · {OVA.autor.cargo}
      </p>
      <p>
        {OVA.autor.instituicao} · {OVA.autor.campus} · {OVA.disciplina} · {OVA.categoria}
      </p>
      <p>
        Conteúdo {OVA.licencaConteudo} · código {OVA.licencaCodigo} ·{" "}
        <a href={OVA.repositorio} target="_blank" rel="noreferrer">
          Repositório no GitHub
        </a>
      </p>
    </section>
  );
}
