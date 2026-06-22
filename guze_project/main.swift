import Foundation

print("Welcome to My Swift App!")
print("-----------------------")

func greet(name: String) {
    print("Hello, \(name)!")
}

print("What's your name?")
if let name = readLine() {
    greet(name: name)
} else {
    print("Hello, stranger!")
}

print("\nThis app was written in Swift and runs on Windows!")