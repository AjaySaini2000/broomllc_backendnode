// for (let i = 0; i < 6 ; i++){
//     let output = ''
//     for (let j = 0; j < 6-i; j++){
//         output += ' '
//     }
//     for (let k = 1; k<=i;k++){
//         output +='*'
//     }
//     console.log(output);
// }


// for (let i = 0; i < 10 ; i++){
//     let output = ''
//     for (let j = 0; j < 10-i; j++){
//         output += ' '
//     }
//     for (let k = 1; k<=(2 * i + 1);k++){
//         output +='*'
//     }
//     console.log(output);
// }

// const n = 5; // Height of the diamond (number of rows in the upper half)

// for (let i = 1; i <= n; i++) {
//     let output = '';

//     // Add spaces for the upper half
//     for (let j = 1; j <= n - i; j++) {
//         output += ' ';
//     }

//     // Add asterisks for the upper half
//     for (let k = 1; k <= (2 * i - 1); k++) {
//         output += '*';
//     }

//     console.log(output);
// }

// // Lower half of the diamond
// for (let i = n - 1; i >= 1; i--) {
//     let output = '';

//     // Add spaces for the lower half
//     for (let j = 1; j <= n - i; j++) {
//         output += ' ';
//     }

//     // Add asterisks for the lower half
//     for (let k = 1; k <= (2 * i - 1); k++) {
//         output += '*';
//     }

//     console.log(output);
// }

// let a = 0
// let b = 1 

// const n = 9
// for (let i=0;i<=n;i++){
//     console.log(a);
//     console.log(b);

//     let F = a + b;

//     console.log(F);

//     a = b 

//     b = F     
// }


// function recursiveFunc(n){
//     if (n < 1){
//         return 1
//     }
    
//     return n * (recursiveFunc(n-1))
// };

// console.log(recursiveFunc(5));


// console.log("lets start our restaurant shift");

// setTimeout(function () {
//     console.log("Pizza is ready");
// },3000);


// console.log("serving water to the customer");


// console.log("serving another glass of water to another customer")

// function processOrder (orderName, time){
//     setTimeout(() => {
//        console.log(orderName + "is ready in" + time + "milliseconds") 
//     }, time);
// };

// processOrder("Burger",2000);
// processOrder("CUrry",4000);


// console.log("Shift ended!!");


// const wssWebSocket = new WebSocket("wss://websocketexample.org")

// console.log(wssWebSocket.url);

// wssWebSocket.close();


// print this patten 
// *****
// *   *
// *****
// for (let i = 0; i < 5; i++){
//     let output = ''
//     for (let j = 0; j < 5; j++){
//         if (i === 0 || i === 4){
//             output += '*'
//         }else{
//             if (j === 0 || j === 4){
//                 output += '*'
//             }else{
//                 output += ' '
//             }
//         }
//     }
//     console.log(output);
// }


// function findDuplicates(arr) {
//   const seen = new Set();
//   const duplicates = new Set();
//   arr.forEach((num) => {
//     if (seen.has(num)) {
//       duplicates.add(num);
//     }
//     seen.add(num);
//   });
//   return Array.from(duplicates);
// }

