export default {
 command: ['testbutton'],
 category: 'test',

 run: async ({msg, sock}) => {

 await sock.sendMessage(msg.chat,{
 text:'Prueba botones',
 buttons:[
 {
 buttonId:'hola',
 buttonText:{
 displayText:'Boton 1'
 },
 type:1
 }
 ],
 headerType:1
 },
 {quoted:msg})

 }
}
