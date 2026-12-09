// Console ASCII Art for page load
export const displayConsoleArt = () => {
  const banner = `
⡧⣾⣿⡿⣫⣾⣿⣿⣿⣿⣿⣿⣿⣿⣿⣟⣿⣿⣿⣿⣷⣿⣻⣿⣮⡻⣿⣿⣿⣿
⠇⠛⢻⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡿⣿⣿⣿⣿⣿⣿⣿⣿⣾⣿⣿⣞⢿⠋⠁
⣿⣻⣳⣿⣿⣿⣿⣿⣿⡿⣿⣿⣿⣿⣿⣽⣧⣿⣿⣿⣿⣿⣿⣿⣷⡽⠿⠃⠀⠀
⢾⢳⣿⣿⣿⡝⣿⣿⣿⣧⡽⣿⣿⣿⣿⣷⣻⢳⣿⣿⡿⣿⣿⣿⣭⣥⣤⣤⣶⠀
⡟⣿⣿⣿⣿⣇⣿⡇⣿⣿⣿⡵⡻⣿⣿⣿⣯⢾⣿⣿⣟⠆⡘⡿⣮⡛⡿⣿⣟⠗
⣿⣿⣿⣿⣿⡷⣿⣧⣜⠾⣿⣿⣵⣟⠿⡏⣿⣯⢿⣿⣿⠿⠎⠘⠓⠿⣬⢰⣿⣵
⣾⣿⣿⣿⣿⣿⣹⢿⣯⢸⡷⣶⣮⣥⣲⣜⢿⣿⣞⣏⡥⠒⠉⠩⠟⢧⣾⣼⡿⣿
⢿⣿⣿⣿⣿⣿⣯⡾⠟⣋⡩⠥⠤⢭⣻⣿⣿⣯⣻⢹⣄⣀⣐⣠⣤⣿⣿⣏⣿⣏
⢘⣹⣿⣿⣿⣿⣱⢴⡟⠁⠀⢄⠉⢉⣿⣿⣿⣿⣿⡿⣿⣿⣿⣿⣿⣿⣿⣿⡾⣿
⠇⢎⣿⣿⣿⣿⣿⣷⢷⣾⣼⣶⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡇⡿
⡕⣾⠼⣿⣿⣿⣯⢿⣟⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⡿⢻⡾
⡹⢗⢰⣻⣿⣿⣿⣮⢿⡾⣿⣿⣿⣿⣿⣿⣿⣿⣟⣿⣿⣿⣿⣿⣿⣿⠟⠙⡾⠁
⣷⡽⣲⡢⣳⣻⣿⣿⣏⢿⡽⣿⣿⣿⣿⣿⣾⣿⣿⣿⣿⣿⣿⣿⢿⣿⡞⠇⣕⠐
⢴⠁⠀⠻⣷⣽⡽⣿⣿⣦⠿⡍⠻⣻⣿⠿⣿⣿⣿⣿⠿⠿⠋⠁⢸⣿⡇⡔⢀⣧
⣰⣾⣦⣀⠈⠻⣾⡾⢿⣿⣷⡘⠄⠉⠛⠉⠉⠛⠻⠋⠀⠀⠀⠀⢸⣿⡇⠀⢸⣿
⢸⣿⣿⣿⣷⣦⣀⠙⠳⠹⣿⣧⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⣼⣿⠇⣴⠀⣿
`
  console.log('%c' + banner, 'background: black; color: white')

  // Styled welcome message
  console.log(
    '%c ✨ Welcome to Booking App ✨',
    'color: #FF69B4; font-size: 24px; font-weight: bold; text-shadow: 2px 2px 4px rgba(255,105,180,0.5); background: linear-gradient(45deg, #FFE4E1, #FFF0F5); padding: 15px; border-radius: 15px; border: 3px solid #FF69B4; margin: 10px 0;'
  )

  // App info
  console.log(
    '%c 🌸 Spa & Beauty Booking System 🌸',
    'color: #9370DB; font-size: 18px; font-weight: bold; background: linear-gradient(45deg, #E6E6FA, #F0F8FF); padding: 10px; border-radius: 10px; border: 2px dashed #9370DB;'
  )

  // Developer info
  console.log(
    '%c Made with ❤️ by Developer Team',
    'color: #FF1493; font-size: 14px; font-style: italic; background: #FFF0F5; padding: 8px; border-radius: 8px;'
  )

  // Fun message
  console.log(
    '%c Ready to book your perfect spa day! ✨',
    'color: #32CD32; font-size: 16px; font-weight: bold; background: linear-gradient(45deg, #F0FFF0, #HONEYDEW); padding: 8px; border-radius: 8px;'
  )
}
