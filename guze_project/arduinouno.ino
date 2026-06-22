#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <SoftwareSerial.h>

// OLED display
#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
#define OLED_RESET -1
Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, OLED_RESET);

// SIM900 GSM Module
SoftwareSerial SIM900(7, 8);   // RX=7, TX=8  (match your wiring)
const String PHONE_NUMBER = "+250784484835";

// Sensor pins
const int VOLTAGE_SENSOR_PIN = A3;
const int CURRENT_SENSOR_PIN = A1;

// Relay and buzzer
const int RELAY_PIN = 9;
const int BUZZER = 10;

// Voltage & current conversion constants
const float VOLTAGE_REF = 5.0;       // Arduino reference voltage
const int ADC_RESOLUTION = 1023;     // 10-bit ADC

// Voltage thresholds
const float VOLTAGE_THRESHOLD = 230.0; // Turn on relay if voltage < 230V
const float HIGH_VOLTAGE_THRESHOLD = 250.0; // High voltage threshold

// Current sensor sensitivity (ACS712 example, 5A version = 185 mV/A)
const float CURRENT_SENSITIVITY = 0.185; 
const float CURRENT_OFFSET = VOLTAGE_REF / 2; // Assuming sensor outputs 2.5V at 0A

// Timing
unsigned long previousMillis = 0;
const long interval = 1000; // Update every 1 second

// Energy tracking
float totalEnergy = 0; // in Joules

// Voltage state tracking for SMS alerts
enum VoltageState {
  UNDER_VOLTAGE,
  NORMAL_VOLTAGE,
  HIGH_VOLTAGE
};
VoltageState currentVoltageState = NORMAL_VOLTAGE;
VoltageState previousVoltageState = NORMAL_VOLTAGE;
bool sim900Initialized = false;

// Function to initialize SIM900 module
void initializeSIM900() {
  SIM900.begin(19200);
  delay(2000);
  Serial.println("Initializing SIM900...");
  
  // Wake up SIM900
  SIM900.println("AT");
  delay(1000);
  
  // Set SMS text mode
  SIM900.println("AT+CMGF=1");
  delay(1000);
  
  sim900Initialized = true;
  Serial.println("SIM900 initialized!");
}

// Function to send SMS
void sendSMS(String message) {
  if (!sim900Initialized) {
    initializeSIM900();
  }
  
  Serial.println("Sending SMS...");
  
  // Send SMS command
  SIM900.print("AT+CMGS=\"");
  SIM900.print(PHONE_NUMBER);
  SIM900.println("\"");
  delay(1000);
  
  // SMS CONTENT
  SIM900.println(message);
  delay(500);
  
  // End SMS with CTRL+Z
  SIM900.write(26);   // ASCII code for Ctrl+Z
  delay(3000);
  
  Serial.println("SMS Sent!");
}

// Function to determine voltage state
VoltageState getVoltageState(float voltage) {
  if (voltage < VOLTAGE_THRESHOLD) {
    return UNDER_VOLTAGE;
  } else if (voltage > HIGH_VOLTAGE_THRESHOLD) {
    return HIGH_VOLTAGE;
  } else {
    return NORMAL_VOLTAGE;
  }
}

void setup() {
  Serial.begin(9600);
  Wire.begin();

  pinMode(RELAY_PIN, OUTPUT);
  pinMode(BUZZER, OUTPUT);

  // Initialize SIM900
  initializeSIM900();

  if(!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    Serial.println(F("OLED not found"));
    for(;;);
  }

  display.clearDisplay();
  display.setTextColor(WHITE);
  display.setTextSize(1);
  display.setCursor(10,0);
  display.println("SHEMA PRINCE");
  display.display();
  delay(1000);
}

void loop() {
  unsigned long currentMillis = millis();
  
  if(currentMillis - previousMillis >= interval) {
    previousMillis = currentMillis;

    // Read voltage and current
    float voltageRaw = analogRead(VOLTAGE_SENSOR_PIN);
    float currentRaw = analogRead(CURRENT_SENSOR_PIN);

    // Convert to real values
    float voltage = (voltageRaw * VOLTAGE_REF / ADC_RESOLUTION) * 100; // Adjust your voltage divider scaling
    float current = ((currentRaw * VOLTAGE_REF / ADC_RESOLUTION) - CURRENT_OFFSET) / CURRENT_SENSITIVITY;

    // Calculate power and energy
    float power = voltage * current; // Watts
    totalEnergy += power * (interval / 1000.0); // Joules = W * seconds

    // Determine current voltage state
    currentVoltageState = getVoltageState(voltage);
    
    // Send SMS if voltage state changed (only once per state change)
    if (currentVoltageState != previousVoltageState) {
      String smsMessage = "";
      char voltageStr[10];
      dtostrf(voltage, 5, 2, voltageStr);
      
      switch (currentVoltageState) {
        case UNDER_VOLTAGE:
          smsMessage = "ALERT: Under Voltage Detected! Voltage: " + String(voltageStr) + " V";
          break;
        case NORMAL_VOLTAGE:
          smsMessage = "Voltage Normal. Voltage: " + String(voltageStr) + " V";
          break;
        case HIGH_VOLTAGE:
          smsMessage = "ALERT: High Voltage Detected! Voltage: " + String(voltageStr) + " V";
          break;
      }
      
      sendSMS(smsMessage);
      previousVoltageState = currentVoltageState;
    }

    // Relay control: ON if voltage < threshold, OFF otherwise
    if(voltage < VOLTAGE_THRESHOLD) {
      digitalWrite(RELAY_PIN, HIGH); // Turn relay ON
    } else {
      digitalWrite(RELAY_PIN, LOW);  // Turn relay OFF
    }

    // Buzzer logic: if energy <= 0.1 J, turn on buzzer
    if(totalEnergy <= 0.1) {
      digitalWrite(BUZZER, HIGH);
    } else {
      digitalWrite(BUZZER, LOW);
    }

    // Convert floats to strings for OLED display
    char buf[16];

    display.clearDisplay();
    display.setCursor(0,0);
    display.setTextSize(1);
    display.println("SHEMA PRINCE");

    display.setCursor(0,16);
    dtostrf(voltage, 5, 2, buf);
    display.print("V: "); display.print(buf); display.println(" V");

    display.setCursor(0,28);
    dtostrf(current, 5, 2, buf);
    display.print("I: "); display.print(buf); display.println(" A");

    display.setCursor(0,40);
    dtostrf(power, 5, 2, buf);
    display.print("P: "); display.print(buf); display.println(" W");

    display.setCursor(0,52);
    dtostrf(totalEnergy, 5, 2, buf);
    display.print("E: "); display.print(buf); display.println(" J");

    display.display();

    // Serial output
    Serial.print("Voltage: "); Serial.print(voltage); Serial.print(" V, ");
    Serial.print("Current: "); Serial.print(current); Serial.print(" A, ");
    Serial.print("Power: "); Serial.print(power); Serial.print(" W, ");
    Serial.print("Energy: "); Serial.println(totalEnergy);
  }
}
