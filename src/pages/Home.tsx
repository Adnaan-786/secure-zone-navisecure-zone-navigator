import { useState, useEffect } from "react";
import { Shield, MapPin, Users, User, Bell, LogOut, Phone, Clock, History, Zap, Mic, MicOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { SOSButton } from "@/components/SOSButton";
import { EmergencyMode } from "@/components/EmergencyMode";
import { SafeRouteDemo } from "@/components/SafeRouteDemo";
import { FakeCallDialog } from "@/components/FakeCallDialog";
import { FakeCallScreen } from "@/components/FakeCallScreen";
import { CheckInTimer } from "@/components/CheckInTimer";
import { LocationShareCard } from "@/components/LocationShareCard";
import { AlertHistoryCard } from "@/components/AlertHistoryCard";
import { useVoiceActivation } from "@/hooks/useVoiceActivation";
import { ThemeToggle } from "@/components/ThemeToggle";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

type ViewMode = "home" | "safe-route";
type BottomTab = "home" | "contacts" | "activity" | "profile";

const Home = () => {
  const [isEmergencyMode, setIsEmergencyMode] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("home");
  const [activeTab, setActiveTab] = useState<BottomTab>("home");
  const [showFakeCallDialog, setShowFakeCallDialog] = useState(false);
  const [showFakeCall, setShowFakeCall] = useState(false);
  const [fakeCallName, setFakeCallName] = useState("Mom");
  const [checkInActive, setCheckInActive] = useState(false);
  const [locationSharing, setLocationSharing] = useState(false);
  const [voiceActivationEnabled, setVoiceActivationEnabled] = useState(false);
  const navigate = useNavigate();

  const handleSOSActivate = () => {
    setIsEmergencyMode(true);
    toast.error("EMERGENCY ACTIVATED", {
      description: "Contacting emergency services and trusted contacts...",
    });
  };

  const { isListening, isSupported } = useVoiceActivation({
    onTrigger: handleSOSActivate,
    keywords: ['emergency', 'help', 'sos'],
    isEnabled: voiceActivationEnabled
  });

  const handleDeactivate = () => {
    setIsEmergencyMode(false);
    toast.success("Emergency Cancelled", {
      description: "All alerts have been cancelled successfully.",
    });
  };

  const handleLogout = () => {
    toast.success("Logged out successfully");
    navigate("/");
  };

  const handleFakeCall = (name: string, delay: number) => {
    setFakeCallName(name);
    toast.success(`Fake call scheduled`, {
      description: `Your phone will ring in ${delay} seconds`,
    });
    setTimeout(() => {
      setShowFakeCall(true);
    }, delay * 1000);
  };

  const handleCheckInTimeout = () => {
    toast.error("Check-in missed!", {
      description: "Emergency contacts have been notified",
    });
    setCheckInActive(false);
  };

  const handleCheckIn = () => {
    toast.success("Check-in successful!", {
      description: "You're marked as safe",
    });
    setCheckInActive(false);
  };

  if (isEmergencyMode) {
    return <EmergencyMode onDeactivate={handleDeactivate} />;
  }

  if (showFakeCall) {
    return (
      <FakeCallScreen
        callerName={fakeCallName}
        onAnswer={() => {
          setShowFakeCall(false);
          toast.success("Call ended");
        }}
        onDecline={() => {
          setShowFakeCall(false);
          toast.info("Call declined");
        }}
      />
    );
  }

  if (viewMode === "safe-route") {
    return <SafeRouteDemo onBack={() => setViewMode("home")} />;
  }

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-gradient-to-br from-background via-accent/20 to-primary/10 flex flex-col pb-20 relative overflow-hidden">
        {/* Enhanced Animated background elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-primary/15 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-safe/15 rounded-full blur-3xl animate-pulse animation-delay-1000" />
          <div className="absolute top-1/2 left-1/2 w-[300px] h-[300px] bg-accent/10 rounded-full blur-3xl animate-pulse animation-delay-2000" />
          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-background/50 via-transparent to-background/30" />
        </div>

      {/* Header with gradient */}
      <header className="bg-gradient-to-r from-card/80 via-card/60 to-card/80 border-b backdrop-blur-xl sticky top-0 z-40 shadow-lg">
        <div className="px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-primary via-primary/80 to-safe rounded-xl shadow-lg">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-xl bg-gradient-to-r from-primary to-safe bg-clip-text text-transparent">SafeGuard</h1>
              <p className="text-xs text-muted-foreground">Always Protected</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="relative hover:bg-primary/10">
                  <Bell className="w-5 h-5" />
                  <span className="absolute top-1 right-1 w-2 h-2 bg-safe rounded-full animate-pulse" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Notifications</p>
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleLogout}
                  className="hover:bg-destructive/10"
                >
                  <LogOut className="w-5 h-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Logout</p>
              </TooltipContent>
            </Tooltip>
          </div>
        </div>
      </header>

        {/* Main Content */}
        <main className="flex-1 overflow-auto relative z-10">
          {activeTab === "home" && (
            <div className="space-y-5 p-4 max-w-2xl mx-auto animate-fade-in">
              {/* Voice Activation - Top Position */}
              {isSupported && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className={`border-2 rounded-2xl p-4 shadow-xl backdrop-blur-md transition-all cursor-pointer ${
                      isListening 
                        ? 'bg-gradient-to-r from-primary/30 via-safe/20 to-primary/30 border-primary/50 animate-pulse' 
                        : 'bg-gradient-to-r from-card/70 to-card/50 border-primary/20 hover:border-primary/40'
                    }`}>
                      <div className="flex items-center gap-3">
                        <Button
                          size="icon"
                          variant={voiceActivationEnabled ? "default" : "outline"}
                          onClick={() => {
                            setVoiceActivationEnabled(!voiceActivationEnabled);
                            toast.success(
                              voiceActivationEnabled 
                                ? "Voice activation disabled" 
                                : "Voice activation enabled - Say 'Emergency' to trigger SOS"
                            );
                          }}
                          className={isListening ? "animate-pulse" : ""}
                        >
                          {voiceActivationEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                        </Button>
                        <div className="flex-1">
                          <p className="font-semibold text-sm flex items-center gap-2">
                            Voice Activation
                            {isListening && (
                              <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full animate-pulse">
                                Listening...
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {voiceActivationEnabled 
                              ? "Say 'Emergency', 'Help', or 'SOS' to activate" 
                              : "Tap to enable hands-free activation"}
                          </p>
                        </div>
                      </div>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Enable hands-free SOS activation with voice commands</p>
                  </TooltipContent>
                </Tooltip>
              )}

              {/* Two Column Layout */}
              <div className="grid lg:grid-cols-2 gap-5">
                {/* Left Column - SOS Button */}
                <div className="lg:col-span-2">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="bg-gradient-to-br from-card/80 to-card/40 backdrop-blur-md rounded-3xl p-8 shadow-2xl border-2 border-primary/20 hover:border-primary/40 transition-all">
                        <div className="flex justify-center">
                          <SOSButton
                            onActivate={handleSOSActivate}
                            isEmergencyMode={isEmergencyMode}
                          />
                        </div>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Hold for 3 seconds to activate emergency mode</p>
                    </TooltipContent>
                  </Tooltip>
                </div>

                {/* Status Banner */}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="bg-gradient-to-r from-safe/20 via-primary/10 to-safe/20 border-2 border-safe/30 rounded-2xl p-4 shadow-xl backdrop-blur-md hover:shadow-2xl transition-all cursor-pointer">
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <div className="w-3 h-3 bg-safe rounded-full animate-pulse" />
                          <div className="absolute inset-0 w-3 h-3 bg-safe rounded-full animate-ping" />
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-sm">All Systems Operational</p>
                          <p className="text-xs text-muted-foreground">
                            GPS Active • 3 Contacts • Emergency Ready
                          </p>
                        </div>
                      </div>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Your safety systems are active and monitoring</p>
                  </TooltipContent>
                </Tooltip>

                {/* Location Sharing */}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div>
                      <LocationShareCard
                        isActive={locationSharing}
                        duration={30}
                        onToggle={() => {
                          setLocationSharing(!locationSharing);
                          toast.success(
                            locationSharing ? "Location sharing stopped" : "Location sharing started"
                          );
                        }}
                      />
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Share your live location with trusted contacts</p>
                  </TooltipContent>
                </Tooltip>
              </div>

              {/* Check-in Timer - Full Width if Active */}
              {checkInActive && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div>
                      <CheckInTimer
                        duration={5}
                        onTimeout={handleCheckInTimeout}
                        onCheckIn={handleCheckIn}
                      />
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Check in before timer expires to confirm safety</p>
                  </TooltipContent>
                </Tooltip>
              )}

              {/* Quick Actions Grid - Redesigned */}
              <div>
                <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <Zap className="w-5 h-5 text-primary" />
                  Quick Actions
                </h2>
                <div className="grid grid-cols-2 gap-4">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        onClick={() => setShowFakeCallDialog(true)}
                        className="group bg-gradient-to-br from-primary/20 to-primary/5 border-2 border-primary/30 rounded-2xl p-5 text-left hover:shadow-xl hover:scale-[1.02] active:scale-95 transition-all backdrop-blur-md"
                      >
                        <div className="p-3 bg-primary/30 rounded-xl w-fit mb-3 group-hover:scale-110 transition-transform">
                          <Phone className="w-6 h-6 text-primary" />
                        </div>
                        <h3 className="font-bold text-sm mb-1">Fake Call</h3>
                        <p className="text-xs text-muted-foreground">
                          Emergency escape
                        </p>
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Schedule a fake incoming call to escape uncomfortable situations</p>
                    </TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        onClick={() => {
                          if (!checkInActive) {
                            setCheckInActive(true);
                            toast.success("Check-in timer started", {
                              description: "Remember to check in within 5 minutes",
                            });
                          }
                        }}
                        className="group bg-gradient-to-br from-safe/20 to-safe/5 border-2 border-safe/30 rounded-2xl p-5 text-left hover:shadow-xl hover:scale-[1.02] active:scale-95 transition-all backdrop-blur-md"
                      >
                        <div className="p-3 bg-safe/30 rounded-xl w-fit mb-3 group-hover:scale-110 transition-transform">
                          <Clock className="w-6 h-6 text-safe" />
                        </div>
                        <h3 className="font-bold text-sm mb-1">Check-In Timer</h3>
                        <p className="text-xs text-muted-foreground">
                          Set safety timer
                        </p>
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Start a timer - contacts will be alerted if you don't check in</p>
                    </TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        onClick={() => setViewMode("safe-route")}
                        className="group bg-gradient-to-br from-accent/30 to-accent/10 border-2 border-accent/40 rounded-2xl p-5 text-left hover:shadow-xl hover:scale-[1.02] active:scale-95 transition-all backdrop-blur-md"
                      >
                        <div className="p-3 bg-accent/40 rounded-xl w-fit mb-3 group-hover:scale-110 transition-transform">
                          <MapPin className="w-6 h-6 text-primary" />
                        </div>
                        <h3 className="font-bold text-sm mb-1">Safe Route</h3>
                        <p className="text-xs text-muted-foreground">
                          AI-powered navigation
                        </p>
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Find the safest route based on crime data and lighting</p>
                    </TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        onClick={() => setActiveTab("contacts")}
                        className="group bg-gradient-to-br from-primary/15 to-primary/5 border-2 border-primary/25 rounded-2xl p-5 text-left hover:shadow-xl hover:scale-[1.02] active:scale-95 transition-all backdrop-blur-md"
                      >
                        <div className="p-3 bg-primary/20 rounded-xl w-fit mb-3 group-hover:scale-110 transition-transform">
                          <Users className="w-6 h-6 text-primary" />
                        </div>
                        <h3 className="font-bold text-sm mb-1">Contacts</h3>
                        <p className="text-xs text-muted-foreground">
                          3 trusted contacts
                        </p>
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Manage your trusted emergency contacts</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
              </div>

              {/* Safety Features Info */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="bg-gradient-to-br from-card/70 to-card/40 backdrop-blur-md rounded-2xl p-6 border-2 border-primary/20 shadow-xl hover:shadow-2xl transition-all cursor-pointer">
                    <h3 className="font-bold text-sm flex items-center gap-2 mb-4">
                      <Shield className="w-5 h-5 text-primary" />
                      Safety Features
                    </h3>
                    <div className="space-y-2.5 text-sm">
                      <div className="flex gap-3">
                        <span className="text-safe shrink-0 font-bold">✓</span>
                        <span className="text-muted-foreground">
                          <strong className="text-foreground">Hold-to-activate</strong> prevents false alarms
                        </span>
                      </div>
                      <div className="flex gap-3">
                        <span className="text-safe shrink-0 font-bold">✓</span>
                        <span className="text-muted-foreground">
                          <strong className="text-foreground">Auto 112 calling</strong> with location data
                        </span>
                      </div>
                      <div className="flex gap-3">
                        <span className="text-safe shrink-0 font-bold">✓</span>
                        <span className="text-muted-foreground">
                          <strong className="text-foreground">Dual-channel alerts</strong> SMS + Push
                        </span>
                      </div>
                      <div className="flex gap-3">
                        <span className="text-safe shrink-0 font-bold">✓</span>
                        <span className="text-muted-foreground">
                          <strong className="text-foreground">Crime-aware routing</strong> AI optimization
                        </span>
                      </div>
                    </div>
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p>View all active safety features and protections</p>
                </TooltipContent>
              </Tooltip>
            </div>
          )}

        {activeTab === "contacts" && (
          <div className="p-4 max-w-2xl mx-auto space-y-5 animate-fade-in">
            <div>
              <h1 className="text-2xl font-bold mb-1">Trusted Contacts</h1>
              <p className="text-sm text-muted-foreground">
                Emergency contacts notified during SOS
              </p>
            </div>
            
            <div className="space-y-3">
              {[
                { name: "Mom", phone: "+91 98765 43210", relation: "Mother", verified: true },
                { name: "Dad", phone: "+91 98765 43211", relation: "Father", verified: true },
                { name: "Best Friend", phone: "+91 98765 43212", relation: "Friend", verified: false },
              ].map((contact, idx) => (
                <div
                  key={idx}
                  className="bg-card border-2 rounded-2xl p-5 flex items-center gap-4 hover:shadow-lg transition-all hover:scale-[1.01]"
                >
                  <div className="p-4 bg-gradient-to-br from-primary/20 to-primary/10 rounded-xl">
                    <Users className="w-6 h-6 text-primary" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold">{contact.name}</h3>
                      {contact.verified && (
                        <span className="text-xs bg-safe/20 text-safe px-2 py-0.5 rounded-full font-medium">
                          Verified
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{contact.phone}</p>
                    <p className="text-xs text-muted-foreground">{contact.relation}</p>
                  </div>
                  <Button variant="outline" size="sm">Edit</Button>
                </div>
              ))}
            </div>
            
            <Button className="w-full" size="lg">
              <Users className="w-4 h-4 mr-2" />
              Add New Contact
            </Button>
          </div>
        )}

        {activeTab === "activity" && (
          <div className="p-4 max-w-2xl mx-auto space-y-5 animate-fade-in">
            <div>
              <h1 className="text-2xl font-bold mb-1">Activity History</h1>
              <p className="text-sm text-muted-foreground">
                Track all your safety events
              </p>
            </div>
            <AlertHistoryCard />
          </div>
        )}

        {activeTab === "profile" && (
          <div className="p-4 max-w-2xl mx-auto space-y-6 animate-fade-in">
            <h1 className="text-2xl font-bold">Emergency Profile</h1>
            
            <div className="bg-gradient-to-br from-card to-primary/5 border-2 rounded-2xl p-6 shadow-lg">
              <div className="flex items-center gap-4">
                <div className="p-5 bg-gradient-to-br from-primary to-primary/70 rounded-2xl shadow-lg">
                  <User className="w-10 h-10 text-white" />
                </div>
                <div>
                  <h2 className="font-bold text-xl">Jane Doe</h2>
                  <p className="text-sm text-muted-foreground">jane.doe@example.com</p>
                </div>
              </div>
            </div>

            <div className="bg-card border-2 rounded-2xl p-6 space-y-4 shadow-lg">
              <h3 className="font-bold flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary" />
                Medical Information
              </h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between p-3 bg-accent/50 rounded-lg">
                  <span className="text-muted-foreground">Blood Type</span>
                  <span className="font-semibold">O+</span>
                </div>
                <div className="flex justify-between p-3 bg-accent/50 rounded-lg">
                  <span className="text-muted-foreground">Allergies</span>
                  <span className="font-semibold">None</span>
                </div>
                <div className="flex justify-between p-3 bg-accent/50 rounded-lg">
                  <span className="text-muted-foreground">Medications</span>
                  <span className="font-semibold">None</span>
                </div>
              </div>
              <Button variant="outline" className="w-full">
                Edit Medical Info
              </Button>
            </div>

            <div className="bg-card border-2 rounded-2xl p-6 space-y-3 shadow-lg">
              <h3 className="font-bold">Settings</h3>
              <Button variant="outline" className="w-full justify-start">
                🔐 Emergency Cancel Code
              </Button>
              <Button variant="outline" className="w-full justify-start">
                🔔 Notification Preferences
              </Button>
              <Button variant="outline" className="w-full justify-start">
                🛡️ Privacy & Security
              </Button>
            </div>
          </div>
        )}
        </main>

        {/* Bottom Navigation - Enhanced */}
        <nav className="fixed bottom-0 left-0 right-0 bg-card/90 border-t-2 border-primary/10 z-50 backdrop-blur-xl shadow-2xl">
          <div className="flex justify-around items-center px-2 py-1">
          {[
            { id: "home" as BottomTab, icon: Shield, label: "Home" },
            { id: "contacts" as BottomTab, icon: Users, label: "Contacts" },
            { id: "activity" as BottomTab, icon: History, label: "Activity" },
            { id: "profile" as BottomTab, icon: User, label: "Profile" },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center gap-1 py-2 px-4 rounded-xl transition-all ${
                  isActive
                    ? "text-primary bg-gradient-to-br from-primary/20 to-primary/10 scale-105 shadow-lg"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent/30"
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? "animate-scale-in" : ""}`} />
                <span className="text-xs font-medium">{tab.label}</span>
              </button>
            );
          })}
          </div>
        </nav>

        <FakeCallDialog
          open={showFakeCallDialog}
          onOpenChange={setShowFakeCallDialog}
          onTrigger={handleFakeCall}
        />
      </div>
    </TooltipProvider>
  );
};

export default Home;
