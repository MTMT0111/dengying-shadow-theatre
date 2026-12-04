using System;
using LanternTheatre;

public static class RehearsalChecks
{
    private static void Require(bool ok, string message)
    {
        if (!ok) throw new InvalidOperationException(message);
    }

    private static void For(UmbrellaRehearsal game, int fps, float seconds, int x=0, int front=0, int rear=0, bool away=false)
    {
        int frames = (int)Math.Round(seconds * fps);
        for(int i = 0; i < frames; i++) game.Advance(1f/fps,x,front,rear,away);
    }

    public static string Run()
    {
        foreach(int fps in new[] {30,60,120})
        {
            var g=new UmbrellaRehearsal();
            For(g,fps,2,x:1);
            Require(g.Current==Cue.Backstage,"Lamp must be lit manually");
            g.Confirm();
            For(g,fps,1.3f);
            Require(g.Current==Cue.Walk,"Through-paper transition");
            For(g,fps,1.4f,x:1);
            Require(g.Current==Cue.Offer,"Reach partner");
            For(g,fps,.5f,x:-1);
            Require(g.Current==Cue.Walk,"Stepping away clears stance");
            For(g,fps,.5f,x:1);
            For(g,fps,.98f,front:1);
            For(g,fps,1);
            Require(g.Current==Cue.Offer,"Both rods are required");
            For(g,fps,.58f,rear:1);
            For(g,fps,.15f);
            Require(g.Current==Cue.Offer,"A fleeting pose cannot complete the offer");
            For(g,fps,1);
            Require(g.Current==Cue.Wind,"Settled two-rod pose advances");
            For(g,fps,1.85f);
            Require(g.Retries==1 && g.Current==Cue.Wind,"Wind miss restarts only the gust");
            For(g,fps,1.85f,away:true);
            Require(g.Current==Cue.Return,"Leaving the screen avoids wind");
            For(g,fps,.7f,away:true);
            Require(g.Current==Cue.Return,"The final return must be intentional");
            For(g,fps,.6f);
            Require(g.Current==Cue.Curtain,"Return completes the handoff");
            g.Confirm();
            Require(g.Current==Cue.Backstage && g.Retries==0 && g.Forearm==0 && g.Depth==0,"Replay resets state");
        }
        return "Passed rehearsal checks at 30, 60 and 120 frames per second.";
    }
}
