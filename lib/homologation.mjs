export const homologationCopy={
 pt:{badge:'Em homologação · exclusiva para assinantes',ribbon:'Em homologação · peça ainda não testada',warning:'Esta peça ainda não foi testada em impressão e montagem. Encaixes, suportes e acabamento podem precisar de ajustes. Baixe para testar e, se encontrar algum problema, avise o Tio Lira.'},
 en:{badge:'Testing · subscribers only',ribbon:'Testing · design not yet tested',warning:'This design has not yet been tested through printing and assembly. Fit, supports and finish may need adjustments. Download it to test and let Tio Lira know if you find an issue.'},
 es:{badge:'En pruebas · exclusiva para suscriptores',ribbon:'En homologación · pieza aún no probada',warning:'Esta pieza aún no se ha probado mediante impresión y montaje. Los encajes, soportes y acabado pueden requerir ajustes. Descárgala para probarla y avisa a Tio Lira si encuentras algún problema.'},
 fr:{badge:'En test · réservée aux abonnés',ribbon:'En test · création non encore testée',warning:'Cette création n’a pas encore été testée en impression et en assemblage. Les ajustements, supports et finitions peuvent nécessiter des corrections. Téléchargez-la pour la tester et signalez tout problème à Tio Lira.'}
};
export const isHomologation=product=>product?.access==='subscribers'&&product?.inHomologation===true;
