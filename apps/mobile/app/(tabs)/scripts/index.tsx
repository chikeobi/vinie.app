import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated } from 'react-native';
import { Colors } from '@/constants/Colors';
import { useTheme } from '@/context/ThemeContext';
import { useState } from 'react';
import { ChevronDown } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// ─── Objections Data ────────────────────────────────────────────────────────

const TOP_10_OBJECTIONS = [
    { id: 1, objection: 'The price is too high for this vehicle', response: 'I understand price is important. This model is priced $3,500 below market average. Plus, the warranty coverage and service records add significant value you won\'t find elsewhere.' },
    { id: 2, objection: 'I\'m worried about hidden problems or accidents', response: 'This vehicle has a clean title with no reported accidents. The full service history shows consistent maintenance. We offer a pre-purchase inspection, and there\'s still factory warranty coverage remaining.' },
    { id: 3, objection: 'The mileage seems high', response: 'The mileage is actually very reasonable for the year. Highway miles are easier on the engine than city miles. Plus, with two previous owners and full service records, you know exactly how it\'s been treated.' },
    { id: 4, objection: 'I want to see it in person first', response: 'Absolutely. Let\'s schedule a time for you to see it in person, take it for a test drive, and inspect it closely. I can also walk you through the condition report and service history before you come in.' },
    { id: 5, objection: 'I need time to think about it', response: 'Of course! This won\'t be your only chance. At this price point and condition, it may move quickly. Would you like me to hold it for 24 hours while you decide?' },
    { id: 6, objection: 'My credit isn\'t great / I\'m not sure about financing', response: 'We work with multiple lenders, including those who specialize in second-chance financing. Let me connect you with our finance team — they\'ve helped many customers in similar situations.' },
    { id: 7, objection: 'Can you go lower on the price?', response: 'This is already priced aggressively. If you can find a comparable vehicle in better condition at a lower price, I\'d love to see it. I\'m confident you won\'t.' },
    { id: 8, objection: 'I\'m still shopping around', response: 'That\'s smart. When you compare, make sure you match year, mileage, condition, and ownership history. This one stands out on overall value, and I can show you exactly where it compares well against similar listings.' },
    { id: 9, objection: 'What if something breaks in a month?', response: 'That\'s a fair concern. I can show you the exact remaining factory coverage on this vehicle and review any additional protection options that are available, so you know what is covered before you buy.' },
    { id: 10, objection: 'This isn\'t exactly what I was looking for', response: 'I hear you. But this checks all your boxes and beats your expectations on value. Test drive it — you might fall in love. If not, I have 3 other options I think you\'d like.' },
];

// ─── Steps to the Sale Data ──────────────────────────────────────────────────

const PHASES = [
    {
        emoji: '🎯',
        title: 'BUILD CONNECTION & UNDERSTAND THE BUYER',
        color: '#2563EB',
        badgeBg: '#DBEAFE',
        steps: [
            { id: 1, title: 'Ask discovery questions first', body: 'Find out what they drive now, why they\'re looking, who\'s riding along, and what matters most — safety, fuel, cargo, payments.' },
            { id: 2, title: 'Confirm their lifestyle fit', body: 'Daily commute, road trips, hauling, kids, pets — match the vehicle\'s design to their real life before you walk the lot.' },
        ],
    },
    {
        emoji: '🚗',
        title: 'WALK-AROUND PRESENTATION',
        color: '#16A34A',
        badgeBg: '#DCFCE7',
        steps: [
            { id: 3, title: 'Exterior design & first impression', body: 'Color, body lines, wheel size. Let them feel proud pulling into a parking lot — emotion sells cars.' },
            { id: 4, title: 'Safety features & ratings', body: 'NHTSA/IIHS scores, blind-spot monitoring, automatic emergency braking, lane keep assist. Always tie safety to their family.' },
            { id: 5, title: 'Engine & performance specs', body: 'Horsepower, torque, 0-60, towing/payload capacity. Translate numbers into real-world feeling — "that\'s effortless highway passing power."' },
            { id: 6, title: 'Fuel economy & range', body: 'MPG city/highway or EV range. Calculate their monthly fuel savings vs. their current vehicle — make it a dollar amount.' },
            { id: 7, title: 'Cargo & storage space', body: 'Trunk cubic feet, fold-flat seats, hidden storage, roof rails. Open the trunk and have them visualize loading groceries or luggage.' },
            { id: 8, title: 'Technology & infotainment', body: 'Screen size, Apple CarPlay/Android Auto, wireless charging, heads-up display, surround cameras. Put their phone in their hand and show it live.' },
            { id: 9, title: 'Interior comfort & materials', body: 'Seating material, heating/cooling seats, legroom/headroom, ambient lighting, noise insulation. Have them sit in the driver seat — always.' },
            { id: 10, title: 'Driver-assist & convenience', body: 'Adaptive cruise, parking sensors, auto high beams, remote start, keyless entry. Walk through what a normal morning looks like with these features.' },
            { id: 11, title: 'Trim level & available packages', body: 'Show what they get at each trim and why the step-up is worth it. Anchor on the value gap — "$50/month more, but here\'s what that buys you."' },
        ],
    },
    {
        emoji: '💡',
        title: 'VALUE, TRUST & OWNERSHIP STORY',
        color: '#D97706',
        badgeBg: '#FEF3C7',
        steps: [
            { id: 12, title: 'Reliability & owner reviews', body: 'J.D. Power, Consumer Reports scores, owner testimonials. Third-party credibility eliminates doubt better than anything you say.' },
            { id: 13, title: 'Warranty & protection plans', body: 'Bumper-to-bumper, powertrain, roadside assistance, corrosion. Compare to competitors — make your coverage feel like an advantage.' },
            { id: 14, title: 'Resale & residual value', body: 'Brands like Toyota and Honda hold value. Show the 3-year trade-in projection — buyers want to know this is a smart financial decision.' },
            { id: 15, title: 'Cost of ownership comparison', body: 'Insurance class, average maintenance cost, service intervals. Show the total 5-year cost, not just the sticker — often your car wins here.' },
            { id: 16, title: 'Dealership service & support', body: 'Loaner car policy, service hours, shuttle service, complimentary maintenance. The relationship doesn\'t end at delivery — make that clear.' },
            { id: 17, title: 'Competitive comparison', body: 'Address the 2–3 competitors they\'re likely considering. Be honest about trade-offs but clearly show where your vehicle wins for their specific needs.' },
        ],
    },
    {
        emoji: '🤝',
        title: 'CLOSE & COMMIT',
        color: '#DC2626',
        badgeBg: '#FEE2E2',
        steps: [
            { id: 18, title: 'The test drive experience', body: 'Plan the route deliberately — highway ramp for power, parking lot for cameras, bumpy road for ride comfort. The car sells itself when driven right.' },
            { id: 19, title: 'Payment & finance options', body: 'Monthly breakdown, current incentives, lease vs. buy, trade-in value. Shift focus to monthly impact — "for $X/day more than your current car, you get all of this."' },
            { id: 20, title: 'The ownership vision close', body: 'Paint a picture of life with the car — first road trip, kids in the back, commute transformation. Buying a car is an emotional decision justified by logic.' },
        ],
    },
];

// ─── Objection Item ──────────────────────────────────────────────────────────

function ObjectionItem({ data, isExpanded, onToggle, theme }: { data: typeof TOP_10_OBJECTIONS[0]; isExpanded: boolean; onToggle: () => void; theme: any }) {
    return (
        <View style={[styles.objectItem, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <TouchableOpacity style={styles.objectHeader} onPress={onToggle} activeOpacity={0.7}>
                <View style={styles.objectHeaderContent}>
                    <Text style={[styles.objectNumber, { color: theme.tint }]}>{data.id}</Text>
                    <Text style={[styles.objectTitle, { color: theme.text }]} numberOfLines={2}>{data.objection}</Text>
                </View>
                <Animated.View style={[styles.chevron, { transform: [{ rotate: isExpanded ? '180deg' : '0deg' }] }]}>
                    <ChevronDown size={20} color={theme.icon} strokeWidth={2} />
                </Animated.View>
            </TouchableOpacity>
            {isExpanded && (
                <View style={[styles.objectResponse, { borderTopColor: theme.border }]}>
                    <Text style={[styles.responseLabel, { color: theme.icon }]}>Response:</Text>
                    <Text style={[styles.responseText, { color: theme.text }]}>{data.response}</Text>
                </View>
            )}
        </View>
    );
}

// ─── Step Card ───────────────────────────────────────────────────────────────

function StepCard({ step, color, badgeBg, theme }: { step: { id: number; title: string; body: string }; color: string; badgeBg: string; theme: any }) {
    return (
        <View style={[stepStyles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={[stepStyles.badge, { backgroundColor: badgeBg }]}>
                <Text style={[stepStyles.badgeText, { color }]}>{step.id}</Text>
            </View>
            <View style={stepStyles.cardBody}>
                <Text style={[stepStyles.cardTitle, { color: theme.text }]}>{step.title}</Text>
                <Text style={[stepStyles.cardDesc, { color: theme.icon }]}>{step.body}</Text>
            </View>
        </View>
    );
}

// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function ScriptsScreen() {
    const { actualTheme } = useTheme();
    const theme = Colors[actualTheme];
    const isDark = actualTheme === 'dark';
    const activeTabBackground = isDark ? theme.text : '#1C1C1E';
    const activeTabText = isDark ? theme.background : '#FFFFFF';
    const actionPrimaryText = isDark ? theme.background : '#FFFFFF';
    const insets = useSafeAreaInsets();
    const [activeTab, setActiveTab] = useState<'objections' | 'steps'>('steps');
    const [expandedIds, setExpandedIds] = useState<number[]>([]);

    const toggleExpanded = (id: number) => {
        setExpandedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            {/* Tab switcher */}
            <View style={[styles.tabSwitcher, { borderBottomColor: theme.border, backgroundColor: theme.background }]}>
                <TouchableOpacity
                    style={[
                        styles.switchTab,
                        activeTab === 'steps' && styles.switchTabActive,
                        {
                            backgroundColor: activeTab === 'steps' ? activeTabBackground : theme.card,
                            borderColor: activeTab === 'steps' ? activeTabBackground : theme.border,
                        },
                    ]}
                    onPress={() => setActiveTab('steps')}
                    activeOpacity={0.8}
                >
                    <Text style={[styles.switchTabText, { color: activeTab === 'steps' ? activeTabText : theme.icon }]}>
                        Steps to the Sale
                    </Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[
                        styles.switchTab,
                        activeTab === 'objections' && styles.switchTabActive,
                        {
                            backgroundColor: activeTab === 'objections' ? activeTabBackground : theme.card,
                            borderColor: activeTab === 'objections' ? activeTabBackground : theme.border,
                        },
                    ]}
                    onPress={() => setActiveTab('objections')}
                    activeOpacity={0.8}
                >
                    <Text style={[styles.switchTabText, { color: activeTab === 'objections' ? activeTabText : theme.icon }]}>
                        Objections
                    </Text>
                </TouchableOpacity>
            </View>

            {activeTab === 'objections' ? (
                <>
                    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 80 }]}>
                        <View style={styles.sectionTitleRow}>
                            <Text style={[styles.sectionTitle, { color: theme.text }]}>Objections & Responses</Text>
                            <TouchableOpacity
                                style={[styles.actionBtn, { backgroundColor: expandedIds.length > 0 ? theme.card : theme.tint, borderColor: expandedIds.length > 0 ? theme.border : theme.tint }]}
                                onPress={() => expandedIds.length > 0 ? setExpandedIds([]) : setExpandedIds(TOP_10_OBJECTIONS.map(o => o.id))}
                            >
                                <Text style={[styles.actionBtnTextPrimary, { color: expandedIds.length > 0 ? theme.text : actionPrimaryText }]}>
                                    {expandedIds.length > 0 ? 'Collapse All' : 'Expand All'}
                                </Text>
                            </TouchableOpacity>
                        </View>
                        {TOP_10_OBJECTIONS.map(obj => (
                            <ObjectionItem key={obj.id} data={obj} isExpanded={expandedIds.includes(obj.id)} onToggle={() => toggleExpanded(obj.id)} theme={theme} />
                        ))}
                    </ScrollView>
                </>
            ) : (
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 80 }]}>
{PHASES.map((phase) => (
                        <View key={phase.title} style={stepStyles.phaseBlock}>
                            <View style={stepStyles.phaseHeader}>
                                <Text style={stepStyles.phaseEmoji}>{phase.emoji}</Text>
                                <Text style={[stepStyles.phaseTitle, { color: theme.icon }]}>{phase.title}</Text>
                            </View>
                            {phase.steps.map(step => (
                                <StepCard key={step.id} step={step} color={phase.color} badgeBg={phase.badgeBg} theme={theme} />
                            ))}
                        </View>
                    ))}
                </ScrollView>
            )}
        </View>
    );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
    container: { flex: 1 },
    tabSwitcher: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        paddingTop: 14,
        paddingBottom: 12,
        gap: 8,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    switchTab: {
        flex: 1,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 10,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    switchTabActive: {},
    switchTabText: {
        fontSize: 15,
        fontWeight: '600',
        lineHeight: 20,
    },
    sectionTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
    sectionTitle: { fontSize: 16, lineHeight: 21, fontWeight: '700' },
    sectionSubtitle: { fontSize: 13, lineHeight: 18, fontWeight: '400', marginBottom: 20 },
    actionBar: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12, gap: 10, borderBottomWidth: StyleSheet.hairlineWidth },
    actionBtn: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8, alignItems: 'center', borderWidth: 1 },
    actionBtnTextPrimary: { fontSize: 14, lineHeight: 18, fontWeight: '600' },
    actionBtnTextSecondary: { fontSize: 14, lineHeight: 18, fontWeight: '600' },
    scrollContent: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 116 },
    objectItem: { borderRadius: 14, marginBottom: 14, overflow: 'hidden', borderWidth: 1 },
    objectHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 15, gap: 12 },
    objectHeaderContent: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
    objectNumber: { fontSize: 16, fontWeight: '700', minWidth: 28 },
    objectTitle: { fontSize: 15, lineHeight: 20, fontWeight: '600', flex: 1 },
    chevron: { width: 24, height: 24, justifyContent: 'center', alignItems: 'center' },
    objectResponse: { paddingHorizontal: 18, paddingVertical: 14, borderTopWidth: 1 },
    responseLabel: { fontSize: 12, lineHeight: 16, fontWeight: '700', letterSpacing: 0.5, marginBottom: 6 },
    responseText: { fontSize: 14, lineHeight: 21, fontWeight: '400' },
    header: { paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: StyleSheet.hairlineWidth },
    headerTitle: { fontSize: 24, fontWeight: '700', letterSpacing: 0.2 },
});

const stepStyles = StyleSheet.create({
    phaseBlock: {
        marginBottom: 30,
    },
    phaseHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 14,
    },
    phaseEmoji: {
        fontSize: 16,
    },
    phaseTitle: {
        fontSize: 13,
        fontWeight: '700',
        letterSpacing: 0.6,
        textTransform: 'uppercase',
        flex: 1,
    },
    card: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 14,
        borderRadius: 14,
        borderWidth: 1,
        padding: 18,
        marginBottom: 12,
    },
    badge: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        marginTop: 1,
    },
    badgeText: {
        fontSize: 14,
        fontWeight: '700',
        lineHeight: 18,
    },
    cardBody: {
        flex: 1,
        gap: 5,
    },
    cardTitle: {
        fontSize: 17,
        lineHeight: 22,
        fontWeight: '700',
    },
    cardDesc: {
        fontSize: 15,
        lineHeight: 22,
        fontWeight: '400',
    },
});
