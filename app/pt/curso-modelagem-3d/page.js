import CoursePreRegistration from '../../../components/CoursePreRegistration';
import './course.css';

export const metadata={
 title:'Pré-inscrição · Modelagem com IA do zero | Tio Lira',
 description:'Aprenda a criar prompts, usar ferramentas de IA e desenvolver um projeto 3D da ideia à impressão. Entre na lista do curso de Tio Lira.',
 robots:{index:false,follow:false},
 alternates:{canonical:'https://www.tiolira.com.br/pt/curso-modelagem-3d'}
};

export default function Page(){return <CoursePreRegistration/>}
