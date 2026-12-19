import AdminCoursePreRegistrations from '../../../components/AdminCoursePreRegistrations';
export const metadata={title:'Pré-inscrições do curso · Administração',robots:{index:false,follow:false}};
export default function Page(){return <main className="admin-wrap"><p><a href="/admin">← Administração</a></p><h1>Pré-inscrições · Modelagem 3D</h1><p>Acompanhe os interessados pela primeira turma, atualize a situação e exporte os contatos.</p><AdminCoursePreRegistrations/></main>}
